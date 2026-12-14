import "dotenv/config";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { app } from "../src/app.js";
import { pool } from "../src/config/database.js";

const suite = pool ? describe : describe.skip;

suite("Assessment 07 playback and entitlements", () => {
  const suffix = randomUUID();
  const password = "StreamSphere-Playback-Test-2026!";
  const email = `assessment07-${suffix}@example.test`;

  let user;
  let token;
  let contentId;
  let sessionId;
  let otherSessionId;
  let otherUserId;
  let otherToken;

  beforeAll(async () => {
    const registered = await request(app)
      .post("/api/v1/auth/register")
      .send({ email, password });

    expect(registered.status).toBe(201);
    user = registered.body.data.user;
    token = registered.body.data.accessToken;

    const other = await request(app)
      .post("/api/v1/auth/register")
      .send({
        email: `assessment07-other-${suffix}@example.test`,
        password
      });

    expect(other.status).toBe(201);
    otherUserId = other.body.data.user.id;
    otherToken = other.body.data.accessToken;

    const content = await pool.query(
      `INSERT INTO content
         (title, description, category, content_type,
          duration_seconds, status)
       VALUES ($1, '', 'Assessment', 'movie', 3600, 'published')
       RETURNING id`,
      [`Assessment 07 playback fixture ${suffix}`]
    );
    contentId = content.rows[0].id;

    await pool.query(
      `INSERT INTO media_assets
         (content_id, storage_key, asset_type, mime_type, file_size_bytes)
       VALUES ($1, $2, 'source', 'video/mp4', 1000000)`,
      [contentId, `assessment07/${suffix}/source.mp4`]
    );

    const foreignSession = await pool.query(
      `INSERT INTO playback_sessions
         (user_id, content_id, device_id, status, started_at, expires_at)
       VALUES ($1, $2, $3, 'active', NOW(), NOW() + INTERVAL '1 hour')
       RETURNING id`,
      [otherUserId, contentId, "assessment07-foreign-device"]
    );
    otherSessionId = foreignSession.rows[0].id;

    await pool.query(
      `INSERT INTO subscriptions
         (user_id, plan_code, status, starts_at, ends_at)
       VALUES ($1, 'assessment07-test', 'active',
               NOW() - INTERVAL '1 minute',
               NOW() + INTERVAL '30 days')`,
      [user.id]
    );
  });

  afterAll(async () => {
    if (!pool) return;

    if (user?.id) {
      await pool.query("DELETE FROM users WHERE id = $1", [user.id]);
    }

    if (otherUserId) {
      await pool.query("DELETE FROM users WHERE id = $1", [otherUserId]);
    }

    if (contentId) {
      await pool.query("DELETE FROM content WHERE id = $1", [contentId]);
    }
  });

  it("requires authentication to start playback", async () => {
    const response = await request(app)
      .post("/api/v1/playback/sessions")
      .send({ contentId, deviceId: "test-device" });

    expect(response.status).toBe(401);
  });

  it("rejects malformed playback requests", async () => {
    const response = await request(app)
      .post("/api/v1/playback/sessions")
      .set("Authorization", `Bearer ${token}`)
      .send({ contentId: "invalid", deviceId: "" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("creates an entitled playback session and short-lived token", async () => {
    const response = await request(app)
      .post("/api/v1/playback/sessions")
      .set("Authorization", `Bearer ${token}`)
      .send({ contentId, deviceId: "assessment-device" });

    expect(response.status).toBe(201);
    expect(response.body.data.session.status).toBe("active");
    expect(response.body.data.session.user_id).toBe(user.id);
    expect(response.body.data.media.mimeType).toBe("video/mp4");
    expect(response.body.data.playbackToken).toBeTruthy();
    expect(response.body.data.playbackTokenExpiresInSeconds).toBe(300);

    sessionId = response.body.data.session.id;
  });

  it("lists only the authenticated user's playback sessions", async () => {
    const response = await request(app)
      .get("/api/v1/playback/sessions")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.some((row) => row.id === sessionId)).toBe(true);
    expect(response.body.data.some((row) => row.id === otherSessionId)).toBe(false);
  });

  it("prevents another user from updating the session's progress", async () => {
    const response = await request(app)
      .put(`/api/v1/playback/sessions/${sessionId}/progress`)
      .set("Authorization", `Bearer ${otherToken}`)
      .send({ positionSeconds: 120 });

    expect(response.status).toBe(404);
  });

  it("rejects progress beyond the content duration", async () => {
    const response = await request(app)
      .put(`/api/v1/playback/sessions/${sessionId}/progress`)
      .set("Authorization", `Bearer ${token}`)
      .send({ positionSeconds: 3601 });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_PLAYBACK_POSITION");
  });

  it("records watch progress and completion", async () => {
    const response = await request(app)
      .put(`/api/v1/playback/sessions/${sessionId}/progress`)
      .set("Authorization", `Bearer ${token}`)
      .send({ positionSeconds: 1800, completed: true });

    expect(response.status).toBe(200);
    expect(response.body.data.history.position_seconds).toBe(1800);
    expect(response.body.data.history.completed).toBe(true);
  });

  it("returns the user's watch history", async () => {
    const response = await request(app)
      .get("/api/v1/playback/history")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.some((row) => row.content_id === contentId)).toBe(true);
  });

  it("revokes an active playback session", async () => {
    const response = await request(app)
      .delete(`/api/v1/playback/sessions/${sessionId}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.revoked).toBe(true);
    expect(response.body.data.session.status).toBe("revoked");
  });

  it("does not allow progress updates after revocation", async () => {
    const response = await request(app)
      .put(`/api/v1/playback/sessions/${sessionId}/progress`)
      .set("Authorization", `Bearer ${token}`)
      .send({ positionSeconds: 1900 });

    expect(response.status).toBe(404);
  });

  it("validates watch-history pagination", async () => {
    const response = await request(app)
      .get("/api/v1/playback/history?limit=500")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("Assessment 12 concurrent device sessions: permits two independent active devices", async () => {
    const [first, second] = await Promise.all([
      request(app)
        .post("/api/v1/playback/sessions")
        .set("Authorization", `Bearer ${token}`)
        .send({ contentId, deviceId: `assessment12-device-a-${suffix}` }),
      request(app)
        .post("/api/v1/playback/sessions")
        .set("Authorization", `Bearer ${token}`)
        .send({ contentId, deviceId: `assessment12-device-b-${suffix}` })
    ]);

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(first.body.data.session.id).not.toBe(second.body.data.session.id);
    expect(first.body.data.session.status).toBe("active");
    expect(second.body.data.session.status).toBe("active");
  });

  it("Assessment 12 expired subscription: denies new playback sessions", async () => {
    await pool.query(
      `UPDATE subscriptions
          SET ends_at = NOW() - INTERVAL '1 minute'
        WHERE user_id = $1`,
      [user.id]
    );

    const response = await request(app)
      .post("/api/v1/playback/sessions")
      .set("Authorization", `Bearer ${token}`)
      .send({ contentId, deviceId: `assessment12-expired-${suffix}` });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("SUBSCRIPTION_REQUIRED");
  });});