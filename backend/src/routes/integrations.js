import { Router } from "express";
import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { pool, query } from "../config/database.js";
import { requireAuth, requireRoles } from "../middleware/authenticate.js";

const router = Router();
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const PLANS = Object.freeze({
  basic_monthly: 49900,
  premium_monthly: 99900,
  premium_annual: 999900
});

const EMAIL_TEMPLATES = new Set([
  "payment_confirmation",
  "subscription_activated",
  "media_processing_completed"
]);

function fail(res, status, code, message, requestId) {
  return res.status(status).json({
    error: { code, message, requestId }
  });
}

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

function signingSecret() {
  const secret = process.env.INTEGRATION_SIGNING_SECRET ||
    process.env.JWT_ACCESS_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("Integration signing configuration unavailable.");
  }

  return secret;
}

function sign(value) {
  return createHmac("sha256", signingSecret())
    .update(value)
    .digest("hex");
}

function validIdempotencyKey(value) {
  return typeof value === "string" &&
    /^[A-Za-z0-9._:-]{8,128}$/.test(value);
}

function validEmail(value) {
  return typeof value === "string" &&
    value.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function verifyWebhook(req) {
  const secret = process.env.INTEGRATION_WEBHOOK_SECRET;
  const supplied = req.get("x-streamsphere-signature");

  if (!secret || secret.length < 32 || typeof supplied !== "string") {
    return false;
  }

  const expected = createHmac("sha256", secret)
    .update(JSON.stringify(req.body))
    .digest("hex");

  const normalized = supplied.replace(/^sha256=/i, "");

  if (!/^[a-f0-9]{64}$/i.test(normalized)) {
    return false;
  }

  const expectedBuffer = Buffer.from(expected, "hex");
  const suppliedBuffer = Buffer.from(normalized, "hex");

  return expectedBuffer.length === suppliedBuffer.length &&
    timingSafeEqual(expectedBuffer, suppliedBuffer);
}

router.post(
  "/storage/upload-url",
  requireAuth,
  requireRoles("admin", "media_ops", "content_editor"),
  async (req, res, next) => {
    try {
      const { fileName, contentType, sizeBytes } = req.body ?? {};

      if (
        typeof fileName !== "string" ||
        !/^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/.test(fileName) ||
        typeof contentType !== "string" ||
        !/^(video\/(mp4|webm|quicktime)|image\/(jpeg|png|webp)|text\/vtt)$/.test(contentType) ||
        !Number.isSafeInteger(sizeBytes) ||
        sizeBytes < 1 ||
        sizeBytes > MAX_UPLOAD_BYTES
      ) {
        return fail(
          res, 400, "INVALID_UPLOAD_REQUEST",
          "Invalid file metadata or upload exceeds the 5 MB sandbox limit.",
          req.requestId
        );
      }

      const objectKey = `uploads/${req.user.id}/${randomUUID()}/${fileName}`;
      const expiresAt = Math.floor(Date.now() / 1000) + 300;
      const canonical = `${objectKey}\n${contentType}\n${sizeBytes}\n${expiresAt}`;
      const signature = sign(canonical);

      return res.status(201).json({
        data: {
          objectKey,
          uploadUrl: `http://127.0.0.1:4000/mock-storage/upload/${encodeURIComponent(objectKey)}?expires=${expiresAt}&signature=${signature}`,
          method: "PUT",
          contentType,
          maximumBytes: MAX_UPLOAD_BYTES,
          expiresInSeconds: 300,
          provider: "local-s3-compatible-mock",
          productionReady: false
        },
        requestId: req.requestId
      });
    } catch (error) {
      return next(error);
    }
  }
);

router.post(
  "/cdn/signed-url",
  requireAuth,
  requireRoles("customer", "admin"),
  async (req, res, next) => {
    try {
      const { assetId } = req.body ?? {};

      if (
        typeof assetId !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(assetId)
      ) {
        return fail(res, 400, "INVALID_ASSET_ID", "A valid asset UUID is required.", req.requestId);
      }

      const asset = await query(
        `SELECT ma.id, ma.storage_key, ma.mime_type, c.id AS content_id
           FROM media_assets ma
           JOIN content c ON c.id = ma.content_id
          WHERE ma.id = $1
            AND c.status = 'published'
          LIMIT 1`,
        [assetId]
      );

      if (!asset.rows.length) {
        return fail(res, 404, "MEDIA_NOT_FOUND", "Published media asset not found.", req.requestId);
      }

      const expiresAt = Math.floor(Date.now() / 1000) + 300;
      const canonical = `${asset.rows[0].id}\n${req.user.id}\n${expiresAt}`;
      const signature = sign(canonical);

      return res.json({
        data: {
          assetId,
          contentId: asset.rows[0].content_id,
          mimeType: asset.rows[0].mime_type,
          url: `https://cdn-mock.streamsphere.invalid/media/${assetId}?user=${req.user.id}&expires=${expiresAt}&signature=${signature}`,
          expiresInSeconds: 300,
          provider: "signed-cdn-mock",
          productionReady: false
        },
        requestId: req.requestId
      });
    } catch (error) {
      return next(error);
    }
  }
);

router.post(
  "/transcoding/jobs",
  requireAuth,
  requireRoles("admin", "media_ops"),
  async (req, res, next) => {
    try {
      const { contentId, profile = "720p" } = req.body ?? {};
      const key = req.get("idempotency-key");

      if (
        typeof contentId !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(contentId) ||
        !["360p", "480p", "720p", "1080p"].includes(profile) ||
        !validIdempotencyKey(key)
      ) {
        return fail(res, 400, "INVALID_TRANSCODING_REQUEST", "Valid contentId, profile and Idempotency-Key are required.", req.requestId);
      }

      const content = await query(
        `SELECT id FROM content WHERE id = $1 LIMIT 1`,
        [contentId]
      );

      if (!content.rows.length) {
        return fail(res, 404, "CONTENT_NOT_FOUND", "Content not found.", req.requestId);
      }

      const requestHash = sha256(JSON.stringify({ contentId, profile }));
      const id = randomUUID();

      await query(
        `INSERT INTO transcoding_jobs
           (id, content_id, requested_by, profile, status,
            idempotency_key, request_hash, provider)
         VALUES ($1, $2, $3, $4, 'queued', $5, $6, 'local-mock')
         ON CONFLICT (requested_by, idempotency_key) DO NOTHING`,
        [id, contentId, req.user.id, profile, key, requestHash]
      );

      const existing = await query(
        `SELECT id, content_id, profile, status, provider, created_at, request_hash
           FROM transcoding_jobs
          WHERE requested_by = $1 AND idempotency_key = $2`,
        [req.user.id, key]
      );

      if (!existing.rows.length) {
        return fail(res, 500, "TRANSCODING_JOB_CREATE_FAILED", "Unable to create transcoding job.", req.requestId);
      }

      if (existing.rows[0].request_hash !== requestHash) {
        return fail(res, 409, "IDEMPOTENCY_CONFLICT", "Idempotency key was already used for a different request.", req.requestId);
      }

      const job = existing.rows[0];
      delete job.request_hash;

      return res.status(202).json({
        data: { job, duplicate: job.id !== id, execution: "mock-queued-no-worker" },
        requestId: req.requestId
      });
    } catch (error) {
      return next(error);
    }
  }
);

router.post(
  "/payments/checkout",
  requireAuth,
  requireRoles("customer", "admin"),
  async (req, res, next) => {
    try {
      const { planCode } = req.body ?? {};
      const key = req.get("idempotency-key");

      if (
        typeof planCode !== "string" ||
        !Object.prototype.hasOwnProperty.call(PLANS, planCode) ||
        !validIdempotencyKey(key)
      ) {
        return fail(res, 400, "INVALID_CHECKOUT_REQUEST", "A supported planCode and Idempotency-Key are required.", req.requestId);
      }

      const amount = PLANS[planCode];
      const requestHash = sha256(JSON.stringify({ planCode, amount, currency: "INR" }));
      const id = randomUUID();
      const providerReference = `sandbox_${randomUUID()}`;

      await query(
        `INSERT INTO payment_transactions
           (id, user_id, plan_code, amount_cents, currency, status,
            provider_reference, idempotency_key, request_hash)
         VALUES ($1, $2, $3, $4, 'INR', 'pending', $5, $6, $7)
         ON CONFLICT (user_id, idempotency_key) DO NOTHING`,
        [id, req.user.id, planCode, amount, providerReference, key, requestHash]
      );

      const existing = await query(
        `SELECT id, plan_code, amount_cents, currency, status,
                provider_reference, request_hash
           FROM payment_transactions
          WHERE user_id = $1 AND idempotency_key = $2`,
        [req.user.id, key]
      );

      if (!existing.rows.length) {
        return fail(res, 500, "PAYMENT_CREATE_FAILED", "Unable to create sandbox payment.", req.requestId);
      }

      const payment = existing.rows[0];

      if (payment.request_hash !== requestHash) {
        return fail(res, 409, "IDEMPOTENCY_CONFLICT", "Idempotency key was already used for a different checkout.", req.requestId);
      }

      delete payment.request_hash;

      return res.status(201).json({
        data: {
          payment,
          checkoutUrl: `https://payments-sandbox.streamsphere.invalid/checkout/${payment.id}`,
          provider: "payment-sandbox-mock",
          duplicate: payment.id !== id,
          productionReady: false
        },
        requestId: req.requestId
      });
    } catch (error) {
      return next(error);
    }
  }
);

router.post(
  "/webhooks/payment",
  async (req, res, next) => {
    if (!verifyWebhook(req)) {
      return fail(res, 401, "INVALID_WEBHOOK_SIGNATURE", "Webhook signature verification failed.", req.requestId);
    }

    const event = req.body ?? {};

    if (
      typeof event.id !== "string" ||
      event.id.length < 8 ||
      event.id.length > 160 ||
      event.type !== "payment.succeeded" ||
      typeof event.data?.paymentId !== "string"
    ) {
      return fail(res, 400, "INVALID_WEBHOOK_EVENT", "Unsupported or malformed payment event.", req.requestId);
    }

    let client;

    try {
      client = await pool.connect();
      await client.query("BEGIN");

      const inserted = await client.query(
        `INSERT INTO integration_webhook_events (event_id, event_type, payload)
         VALUES ($1, $2, $3::jsonb)
         ON CONFLICT (event_id) DO NOTHING
         RETURNING event_id`,
        [event.id, event.type, JSON.stringify(event)]
      );

      if (!inserted.rows.length) {
        await client.query("COMMIT");
        return res.json({
          data: { accepted: true, duplicate: true },
          requestId: req.requestId
        });
      }

      const paymentResult = await client.query(
        `SELECT id, user_id, plan_code, status
           FROM payment_transactions
          WHERE id = $1
          FOR UPDATE`,
        [event.data.paymentId]
      );

      if (!paymentResult.rows.length) {
        await client.query("ROLLBACK");
        return fail(res, 404, "PAYMENT_NOT_FOUND", "Payment transaction not found.", req.requestId);
      }

      const payment = paymentResult.rows[0];

      if (payment.status === "pending") {
        await client.query(
          `UPDATE payment_transactions
              SET status = 'succeeded', updated_at = NOW()
            WHERE id = $1`,
          [payment.id]
        );

        await client.query(
          `INSERT INTO subscriptions
             (user_id, plan_code, status, starts_at, ends_at)
           VALUES ($1, $2, 'active', NOW(), NOW() + INTERVAL '30 days')`,
          [payment.user_id, payment.plan_code]
        );
      }

      await client.query("COMMIT");

      return res.json({
        data: { accepted: true, duplicate: false, paymentStatus: "succeeded" },
        requestId: req.requestId
      });
    } catch (error) {
      if (client) {
        try { await client.query("ROLLBACK"); } catch {}
      }
      return next(error);
    } finally {
      client?.release();
    }
  }
);

router.post(
  "/notifications/email",
  requireAuth,
  requireRoles("admin", "subscription_support"),
  async (req, res, next) => {
    try {
      const { recipient, template, variables = {} } = req.body ?? {};
      const key = req.get("idempotency-key");

      if (
        !validEmail(recipient) ||
        typeof template !== "string" ||
        !EMAIL_TEMPLATES.has(template) ||
        !variables ||
        typeof variables !== "object" ||
        Array.isArray(variables) ||
        !validIdempotencyKey(key)
      ) {
        return fail(res, 400, "INVALID_NOTIFICATION_REQUEST", "Valid recipient, approved template, variables and Idempotency-Key are required.", req.requestId);
      }

      const requestHash = sha256(JSON.stringify({ recipient, template, variables }));
      const id = randomUUID();

      await query(
        `INSERT INTO notification_outbox
           (id, user_id, recipient, template, payload, status,
            provider, idempotency_key, request_hash)
         VALUES ($1, $2, $3, $4, $5::jsonb, 'queued',
                 'sandbox-mock', $6, $7)
         ON CONFLICT (user_id, idempotency_key) DO NOTHING`,
        [id, req.user.id, recipient, template, JSON.stringify(variables), key, requestHash]
      );

      const existing = await query(
        `SELECT id, recipient, template, status, provider, request_hash, created_at
           FROM notification_outbox
          WHERE user_id = $1 AND idempotency_key = $2`,
        [req.user.id, key]
      );

      if (!existing.rows.length) {
        return fail(res, 500, "NOTIFICATION_QUEUE_FAILED", "Unable to queue notification.", req.requestId);
      }

      const notification = existing.rows[0];

      if (notification.request_hash !== requestHash) {
        return fail(res, 409, "IDEMPOTENCY_CONFLICT", "Idempotency key was already used for a different notification.", req.requestId);
      }

      delete notification.request_hash;

      return res.status(202).json({
        data: {
          notification,
          duplicate: notification.id !== id,
          delivery: "mock-outbox-queued-not-sent"
        },
        requestId: req.requestId
      });
    } catch (error) {
      return next(error);
    }
  }
);

export default router;
