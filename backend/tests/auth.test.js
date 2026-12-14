import "dotenv/config";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { app } from "../src/app.js";
import { pool } from "../src/config/database.js";

const enabled = Boolean(pool);
const suite = enabled ? describe : describe.skip;

suite("Authentication and authorization integration", () => {
  const suffix = randomUUID();
  const password = "StreamSphere-Test-Password-2026!";
  const emailA = `assessment04-a-${suffix}@example.test`;
  const emailB = `assessment04-b-${suffix}@example.test`;

  let userA;
  let userB;
  let accessA;
  let refreshA;
  let contentId;
  let playlistA;
  let playlistB;

  beforeAll(async () => {
    const registerA = await request(app)
      .post("/api/v1/auth/register")
      .send({ email: emailA, password });

    expect(registerA.status).toBe(201);
    userA = registerA.body.data.user;
    accessA = registerA.body.data.accessToken;
    refreshA = registerA.body.data.refreshToken;

    const registerB = await request(app)
      .post("/api/v1/auth/register")
      .send({ email: emailB, password });

    expect(registerB.status).toBe(201);
    userB = registerB.body.data.user;

    const content = await pool.query(
      `INSERT INTO content
         (title, description, category, content_type, status)
       VALUES ($1, '', 'Assessment', 'movie', 'published')
       RETURNING id`,
      [`Assessment ownership fixture ${suffix}`]
    );
    contentId = content.rows[0].id;

    const firstPlaylist = await pool.query(
      `INSERT INTO playlists (user_id, name)
       VALUES ($1, $2) RETURNING id`,
      [userA.id, `Owner playlist ${suffix}`]
    );
    playlistA = firstPlaylist.rows[0].id;

    const secondPlaylist = await pool.query(
      `INSERT INTO playlists (user_id, name)
       VALUES ($1, $2) RETURNING id`,
      [userB.id, `Other playlist ${suffix}`]
    );
    playlistB = secondPlaylist.rows[0].id;

    await pool.query(
      `INSERT INTO playlist_items (playlist_id, content_id)
       VALUES ($1, $2), ($3, $2)`,
      [playlistA, contentId, playlistB]
    );

    await pool.query(
      `INSERT INTO subscriptions
         (user_id, plan_code, status, starts_at, ends_at)
       VALUES
         ($1, 'assessment-test', 'active', NOW(), NOW() + INTERVAL '30 days'),
         ($2, 'assessment-test', 'active', NOW(), NOW() + INTERVAL '30 days')`,
      [userA.id, userB.id]
    );
  });

  afterAll(async () => {
    if (!pool) return;

    if (userA?.id) {
      await pool.query("DELETE FROM users WHERE id = $1", [userA.id]);
    }

    if (userB?.id) {
      await pool.query("DELETE FROM users WHERE id = $1", [userB.id]);
    }

    if (contentId) {
      await pool.query("DELETE FROM content WHERE id = $1", [contentId]);
    }
  });

  it("registers a customer with a token pair and customer role", async () => {
    expect(userA).toBeTruthy();
    expect(userA.role).toBe("customer");
    expect(accessA).toBeTruthy();
    expect(refreshA).toBeTruthy();
  });

  it("rejects duplicate account registration", async () => {
    const response = await request(app)
      .post("/api/v1/auth/register")
      .send({ email: emailA, password });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("EMAIL_ALREADY_REGISTERED");
  });

  it("rejects weak registration passwords", async () => {
    const response = await request(app)
      .post("/api/v1/auth/register")
      .send({
        email: `weak-${suffix}@example.test`,
        password: "weak"
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("authenticates the registered user", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: emailA.toUpperCase(), password });

    expect(response.status).toBe(200);
    expect(response.body.data.user.id).toBe(userA.id);
    expect(response.body.data.accessToken).toBeTruthy();
    expect(response.body.data.refreshToken).toBeTruthy();
  });

  it("rejects incorrect credentials", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: emailA, password: "Incorrect-Password-2026!" });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("returns the authenticated user's profile", async () => {
    const response = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${accessA}`);

    expect(response.status).toBe(200);
    expect(response.body.data.id).toBe(userA.id);
    expect(response.body.data.email).toBe(emailA);
    expect(response.body.data.role).toBe("customer");
  });

  it("rejects an invalid bearer token", async () => {
    const response = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", "Bearer invalid.token.value");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_ACCESS_TOKEN");
  });

  it("rotates refresh tokens and rejects reuse of the old token", async () => {
    const oldRefresh = refreshA;

    const response = await request(app)
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: oldRefresh });

    expect(response.status).toBe(200);
    expect(response.body.data.accessToken).toBeTruthy();
    expect(response.body.data.refreshToken).toBeTruthy();
    expect(response.body.data.refreshToken).not.toBe(oldRefresh);

    refreshA = response.body.data.refreshToken;
    accessA = response.body.data.accessToken;

    const replay = await request(app)
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: oldRefresh });

    expect(replay.status).toBe(401);
    expect(replay.body.error.code).toBe("INVALID_REFRESH_TOKEN");
  });

  it("allows a customer to list only their own playlists", async () => {
    const response = await request(app)
      .get("/api/v1/resources/playlists")
      .set("Authorization", `Bearer ${accessA}`);

    expect(response.status).toBe(200);
    expect(response.body.data.some((row) => row.id === playlistA)).toBe(true);
    expect(response.body.data.some((row) => row.id === playlistB)).toBe(false);
  });

  it("prevents a customer from reading another customer's playlist by ID", async () => {
    const response = await request(app)
      .get(`/api/v1/resources/playlists/${playlistB}`)
      .set("Authorization", `Bearer ${accessA}`);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("RESOURCE_NOT_FOUND");
  });

  it("allows a customer to list only playlist items belonging to their playlists", async () => {
    const response = await request(app)
      .get("/api/v1/resources/playlist-items")
      .set("Authorization", `Bearer ${accessA}`);

    expect(response.status).toBe(200);
    expect(response.body.data.some((row) => row.playlist_id === playlistA)).toBe(true);
    expect(response.body.data.some((row) => row.playlist_id === playlistB)).toBe(false);
  });

  it("allows a customer to retrieve an item using its composite key", async () => {
    const response = await request(app)
      .get(`/api/v1/resources/playlist-items/${playlistA}/${contentId}`)
      .set("Authorization", `Bearer ${accessA}`);

    expect(response.status).toBe(200);
    expect(response.body.data.playlist_id).toBe(playlistA);
    expect(response.body.data.content_id).toBe(contentId);
  });

  it("does not expose another customer's playlist item", async () => {
    const response = await request(app)
      .get(`/api/v1/resources/playlist-items/${playlistB}/${contentId}`)
      .set("Authorization", `Bearer ${accessA}`);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("RESOURCE_NOT_FOUND");
  });

  it("allows a customer to list only their own subscriptions", async () => {
    const response = await request(app)
      .get("/api/v1/resources/subscriptions")
      .set("Authorization", `Bearer ${accessA}`);

    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThan(0);
    expect(response.body.data.every((row) => row.user_id === userA.id)).toBe(true);
  });

  it("blocks customers from editor-only media resources", async () => {
    const response = await request(app)
      .get("/api/v1/resources/media-assets")
      .set("Authorization", `Bearer ${accessA}`);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("blocks customers from administrator-only identity checks", async () => {
    const response = await request(app)
      .get("/api/v1/admin/identity-check")
      .set("Authorization", `Bearer ${accessA}`);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("revokes the refresh token on logout", async () => {
    const response = await request(app)
      .post("/api/v1/auth/logout")
      .send({ refreshToken: refreshA });

    expect(response.status).toBe(200);
    expect(response.body.data.loggedOut).toBe(true);

    const refreshAgain = await request(app)
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: refreshA });

    expect(refreshAgain.status).toBe(401);
    expect(refreshAgain.body.error.code).toBe("INVALID_REFRESH_TOKEN");
  });
});