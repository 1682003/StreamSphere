import "dotenv/config";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { randomUUID, createHmac } from "node:crypto";
import { app } from "../src/app.js";
import { pool } from "../src/config/database.js";

process.env.INTEGRATION_WEBHOOK_SECRET =
  process.env.INTEGRATION_WEBHOOK_SECRET ||
  "assessment08-webhook-secret-for-tests-2026";

const suite = pool ? describe : describe.skip;

suite("Assessment 08 media integrations", () => {
  const suffix = randomUUID();
  const password = "StreamSphere-Integration-Test-2026!";
  let customer;
  let customerToken;
  let admin;
  let adminToken;
  let contentId;
  let assetId;
  let paymentId;

  beforeAll(async () => {
    const customerResponse = await request(app)
      .post("/api/v1/auth/register")
      .send({
        email: `assessment08-customer-${suffix}@example.test`,
        password
      });

    expect(customerResponse.status).toBe(201);
    customer = customerResponse.body.data.user;
    customerToken = customerResponse.body.data.accessToken;

    const adminResponse = await request(app)
      .post("/api/v1/auth/register")
      .send({
        email: `assessment08-admin-${suffix}@example.test`,
        password
      });

    expect(adminResponse.status).toBe(201);
    admin = adminResponse.body.data.user;
    adminToken = adminResponse.body.data.accessToken;

    await pool.query(
      "UPDATE users SET role = 'admin' WHERE id = $1",
      [admin.id]
    );

    const content = await pool.query(
      `INSERT INTO content
         (title, description, category, content_type, duration_seconds, status)
       VALUES ($1, '', 'Assessment08', 'movie', 1800, 'published')
       RETURNING id`,
      [`Assessment 08 fixture ${suffix}`]
    );
    contentId = content.rows[0].id;

    const asset = await pool.query(
      `INSERT INTO media_assets
         (content_id, storage_key, asset_type, mime_type, file_size_bytes)
       VALUES ($1, $2, 'source', 'video/mp4', 1000000)
       RETURNING id`,
      [contentId, `assessment08/${suffix}/source.mp4`]
    );
    assetId = asset.rows[0].id;
  });

  afterAll(async () => {
    if (!pool) return;
    if (customer?.id) await pool.query("DELETE FROM users WHERE id = $1", [customer.id]);
    if (admin?.id) await pool.query("DELETE FROM users WHERE id = $1", [admin.id]);
    if (contentId) await pool.query("DELETE FROM content WHERE id = $1", [contentId]);
  });

  it("requires authentication for storage upload URLs", async () => {
    const response = await request(app)
      .post("/api/v1/integrations/storage/upload-url")
      .send({ fileName: "movie.mp4", contentType: "video/mp4", sizeBytes: 1000 });

    expect(response.status).toBe(401);
  });

  it("enforces media-operations authorization for storage", async () => {
    const response = await request(app)
      .post("/api/v1/integrations/storage/upload-url")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({ fileName: "movie.mp4", contentType: "video/mp4", sizeBytes: 1000 });

    expect(response.status).toBe(403);
  });

  it("creates a bounded, short-lived storage upload URL", async () => {
    const response = await request(app)
      .post("/api/v1/integrations/storage/upload-url")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ fileName: "movie.mp4", contentType: "video/mp4", sizeBytes: 1000000 });

    expect(response.status).toBe(201);
    expect(response.body.data.provider).toBe("local-s3-compatible-mock");
    expect(response.body.data.expiresInSeconds).toBe(300);
    expect(response.body.data.uploadUrl).toContain("signature=");
  });

  it("rejects uploads exceeding the configured size limit", async () => {
    const response = await request(app)
      .post("/api/v1/integrations/storage/upload-url")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ fileName: "large.mp4", contentType: "video/mp4", sizeBytes: 6000000 });

    expect(response.status).toBe(400);
  });

  it("creates a signed CDN mock URL for published media", async () => {
    const response = await request(app)
      .post("/api/v1/integrations/cdn/signed-url")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({ assetId });

    expect(response.status).toBe(200);
    expect(response.body.data.provider).toBe("signed-cdn-mock");
    expect(response.body.data.url).toContain("signature=");
  });

  it("rejects invalid transcoding requests", async () => {
    const response = await request(app)
      .post("/api/v1/integrations/transcoding/jobs")
      .set("Authorization", `Bearer ${adminToken}`)
      .set("Idempotency-Key", "assessment08-invalid")
      .send({ contentId, profile: "16k" });

    expect(response.status).toBe(400);
  });

  it("creates idempotent transcoding jobs", async () => {
    const first = await request(app)
      .post("/api/v1/integrations/transcoding/jobs")
      .set("Authorization", `Bearer ${adminToken}`)
      .set("Idempotency-Key", `transcode-${suffix}`)
      .send({ contentId, profile: "720p" });

    const second = await request(app)
      .post("/api/v1/integrations/transcoding/jobs")
      .set("Authorization", `Bearer ${adminToken}`)
      .set("Idempotency-Key", `transcode-${suffix}`)
      .send({ contentId, profile: "720p" });

    expect(first.status).toBe(202);
    expect(second.status).toBe(202);
    expect(second.body.data.job.id).toBe(first.body.data.job.id);
    expect(second.body.data.duplicate).toBe(true);
  });

  it("rejects reusing a transcoding idempotency key with different data", async () => {
    const response = await request(app)
      .post("/api/v1/integrations/transcoding/jobs")
      .set("Authorization", `Bearer ${adminToken}`)
      .set("Idempotency-Key", `transcode-${suffix}`)
      .send({ contentId, profile: "1080p" });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("IDEMPOTENCY_CONFLICT");
  });

  it("creates idempotent sandbox checkout transactions", async () => {
    const first = await request(app)
      .post("/api/v1/integrations/payments/checkout")
      .set("Authorization", `Bearer ${customerToken}`)
      .set("Idempotency-Key", `payment-${suffix}`)
      .send({ planCode: "premium_monthly" });

    const second = await request(app)
      .post("/api/v1/integrations/payments/checkout")
      .set("Authorization", `Bearer ${customerToken}`)
      .set("Idempotency-Key", `payment-${suffix}`)
      .send({ planCode: "premium_monthly" });

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(second.body.data.payment.id).toBe(first.body.data.payment.id);
    expect(second.body.data.duplicate).toBe(true);
    paymentId = first.body.data.payment.id;
  });

  it("rejects unsupported payment plans", async () => {
    const response = await request(app)
      .post("/api/v1/integrations/payments/checkout")
      .set("Authorization", `Bearer ${customerToken}`)
      .set("Idempotency-Key", `badpayment-${suffix}`)
      .send({ planCode: "unknown_plan" });

    expect(response.status).toBe(400);
  });

  it("rejects unsigned payment webhooks", async () => {
    const response = await request(app)
      .post("/api/v1/integrations/webhooks/payment")
      .send({
        id: `unsigned-${suffix}`,
        type: "payment.succeeded",
        data: { paymentId }
      });

    expect(response.status).toBe(401);
  });

  it("processes a signed payment webhook exactly once", async () => {
    const event = {
      id: `payment-event-${suffix}`,
      type: "payment.succeeded",
      data: { paymentId }
    };

    const signature = createHmac(
      "sha256",
      process.env.INTEGRATION_WEBHOOK_SECRET
    ).update(JSON.stringify(event)).digest("hex");

    const first = await request(app)
      .post("/api/v1/integrations/webhooks/payment")
      .set("x-streamsphere-signature", `sha256=${signature}`)
      .send(event);

    const second = await request(app)
      .post("/api/v1/integrations/webhooks/payment")
      .set("x-streamsphere-signature", `sha256=${signature}`)
      .send(event);

    expect(first.status).toBe(200);
    expect(first.body.data.paymentStatus).toBe("succeeded");
    expect(second.status).toBe(200);
    expect(second.body.data.duplicate).toBe(true);

    const result = await pool.query(
      "SELECT status FROM payment_transactions WHERE id = $1",
      [paymentId]
    );
    expect(result.rows[0].status).toBe("succeeded");

    const subscriptions = await pool.query(
      "SELECT id FROM subscriptions WHERE user_id = $1 AND plan_code = 'premium_monthly'",
      [customer.id]
    );
    expect(subscriptions.rows.length).toBe(1);
  });

  it("queues approved email notifications in the sandbox outbox", async () => {
    const response = await request(app)
      .post("/api/v1/integrations/notifications/email")
      .set("Authorization", `Bearer ${adminToken}`)
      .set("Idempotency-Key", `email-${suffix}`)
      .send({
        recipient: "learner@example.test",
        template: "payment_confirmation",
        variables: { plan: "premium_monthly" }
      });

    expect(response.status).toBe(202);
    expect(response.body.data.notification.provider).toBe("sandbox-mock");
    expect(response.body.data.delivery).toBe("mock-outbox-queued-not-sent");
  });

  it("rejects unapproved email templates", async () => {
    const response = await request(app)
      .post("/api/v1/integrations/notifications/email")
      .set("Authorization", `Bearer ${adminToken}`)
      .set("Idempotency-Key", `emailbad-${suffix}`)
      .send({
        recipient: "learner@example.test",
        template: "arbitrary_html",
        variables: {}
      });

    expect(response.status).toBe(400);
  });
});
