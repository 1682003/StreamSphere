import jwt from "jsonwebtoken";
import { query } from "../config/database.js";

function getJwtSecret() {
  const secret = process.env.JWT_ACCESS_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("JWT_ACCESS_SECRET must contain at least 32 characters.");
  }

  return secret;
}

export async function requireAuth(req, res, next) {
  try {
    const header = req.get("authorization") || "";
    const match = header.match(/^Bearer\s+(.+)$/i);

    if (!match) {
      return res.status(401).json({
        error: {
          code: "AUTHENTICATION_REQUIRED",
          message: "A valid bearer access token is required.",
          requestId: req.requestId
        }
      });
    }

    let payload;

    try {
      payload = jwt.verify(match[1], getJwtSecret(), {
        algorithms: ["HS256"],
        issuer: "streamsphere-api",
        audience: "streamsphere-client"
      });
    } catch {
      return res.status(401).json({
        error: {
          code: "INVALID_ACCESS_TOKEN",
          message: "The access token is invalid or expired.",
          requestId: req.requestId
        }
      });
    }

    if (!payload.sub) {
      return res.status(401).json({
        error: {
          code: "INVALID_ACCESS_TOKEN",
          message: "The access token subject is invalid.",
          requestId: req.requestId
        }
      });
    }

    const result = await query(
      `SELECT id, email, role, status
         FROM users
        WHERE id = $1
        LIMIT 1`,
      [payload.sub]
    );

    const user = result.rows[0];

    if (!user || user.status !== "active") {
      return res.status(401).json({
        error: {
          code: "ACCOUNT_UNAVAILABLE",
          message: "The account is unavailable.",
          requestId: req.requestId
        }
      });
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role
    };

    return next();
  } catch (error) {
    return next(error);
  }
}

export function requireRoles(...allowedRoles) {
  return function roleAuthorization(req, res, next) {
    if (!req.user) {
      return res.status(401).json({
        error: {
          code: "AUTHENTICATION_REQUIRED",
          message: "Authentication is required.",
          requestId: req.requestId
        }
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: {
          code: "FORBIDDEN",
          message: "Your role is not permitted to perform this operation.",
          requestId: req.requestId
        }
      });
    }

    return next();
  };
}