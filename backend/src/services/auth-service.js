import { randomBytes, createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool, query } from "../config/database.js";

const ACCESS_TOKEN_SECONDS = 15 * 60;
const REFRESH_TOKEN_DAYS = 30;
const BCRYPT_ROUNDS = 12;

function getJwtSecret() {
  const secret = process.env.JWT_ACCESS_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("JWT_ACCESS_SECRET must contain at least 32 characters.");
  }

  return secret;
}

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function createAccessToken(user) {
  return jwt.sign(
    { role: user.role },
    getJwtSecret(),
    {
      algorithm: "HS256",
      subject: user.id,
      issuer: "streamsphere-api",
      audience: "streamsphere-client",
      expiresIn: ACCESS_TOKEN_SECONDS
    }
  );
}

function createRefreshToken() {
  return randomBytes(48).toString("hex");
}

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    role: user.role
  };
}

async function issueTokenPair(user, client = null) {
  const refreshToken = createRefreshToken();
  const tokenHash = hashToken(refreshToken);
  const executor = client || { query };

  await executor.query(
    `INSERT INTO auth_refresh_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, NOW() + ($3 * INTERVAL '1 day'))`,
    [user.id, tokenHash, REFRESH_TOKEN_DAYS]
  );

  return {
    accessToken: createAccessToken(user),
    refreshToken,
    tokenType: "Bearer",
    expiresIn: ACCESS_TOKEN_SECONDS,
    user: publicUser(user)
  };
}

export async function registerUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  try {
    const result = await query(
      `INSERT INTO users (email, password_hash, role)
       VALUES ($1, $2, 'customer')
       RETURNING id, email, role`,
      [normalizedEmail, passwordHash]
    );

    return await issueTokenPair(result.rows[0]);
  } catch (error) {
    if (error.code === "23505") {
      const conflict = new Error("An account with this email already exists.");
      conflict.statusCode = 409;
      conflict.code = "EMAIL_ALREADY_REGISTERED";
      throw conflict;
    }

    throw error;
  }
}

export async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  const result = await query(
    `SELECT id, email, password_hash, role, status
       FROM users
      WHERE email = $1
      LIMIT 1`,
    [normalizedEmail]
  );

  const user = result.rows[0];
  const validPassword = user
    ? await bcrypt.compare(password, user.password_hash)
    : await bcrypt.compare(
        password,
        "$2b$12$C6UzMDM.H6dfI/f/IKcEe.9W7Z6yY0L5b5n7k0fQ7V6W2q4G2Y7eK"
      ).catch(() => false);

  if (!user || !validPassword || user.status !== "active") {
    const error = new Error("Email or password is incorrect.");
    error.statusCode = 401;
    error.code = "INVALID_CREDENTIALS";
    throw error;
  }

  return issueTokenPair(user);
}

export async function rotateRefreshToken(rawToken) {
  if (!pool) {
    throw new Error("Database is unavailable.");
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const tokenHash = hashToken(rawToken);

    const result = await client.query(
      `SELECT rt.id AS refresh_id, rt.user_id, rt.expires_at,
              rt.revoked_at, u.id, u.email, u.role, u.status
         FROM auth_refresh_tokens rt
         JOIN users u ON u.id = rt.user_id
        WHERE rt.token_hash = $1
        FOR UPDATE OF rt`,
      [tokenHash]
    );

    const record = result.rows[0];

    if (
      !record ||
      record.revoked_at ||
      new Date(record.expires_at) <= new Date() ||
      record.status !== "active"
    ) {
      await client.query("ROLLBACK");
      const error = new Error("Refresh token is invalid or expired.");
      error.statusCode = 401;
      error.code = "INVALID_REFRESH_TOKEN";
      throw error;
    }

    await client.query(
      `UPDATE auth_refresh_tokens
          SET revoked_at = NOW()
        WHERE id = $1`,
      [record.refresh_id]
    );

    const tokens = await issueTokenPair(record, client);

    await client.query("COMMIT");
    return tokens;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // The transaction may already have been rolled back.
    }
    throw error;
  } finally {
    client.release();
  }
}

export async function revokeRefreshToken(rawToken) {
  const result = await query(
    `UPDATE auth_refresh_tokens
        SET revoked_at = NOW()
      WHERE token_hash = $1
        AND revoked_at IS NULL`,
    [hashToken(rawToken)]
  );

  return result.rowCount > 0;
}

export async function getUserById(userId) {
  const result = await query(
    `SELECT id, email, role, status, created_at
       FROM users
      WHERE id = $1
      LIMIT 1`,
    [userId]
  );

  return result.rows[0] || null;
}