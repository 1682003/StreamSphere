import { Router } from "express";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { query } from "../config/database.js";
import { requireAuth, requireRoles } from "../middleware/authenticate.js";

const router = Router();

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function fail(res, status, code, message, requestId) {
  return res.status(status).json({
    error: { code, message, requestId }
  });
}

function validUuid(value) {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

function getPlaybackSecret() {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("Playback signing configuration is unavailable.");
  }
  return secret;
}

function validateProgress(req, res, next) {
  const { positionSeconds, completed } = req.body ?? {};

  if (
    !Number.isInteger(positionSeconds) ||
    positionSeconds < 0 ||
    (completed !== undefined && typeof completed !== "boolean")
  ) {
    return fail(
      res, 400, "VALIDATION_ERROR",
      "positionSeconds must be a non-negative integer and completed must be boolean.",
      req.requestId
    );
  }

  req.progress = {
    positionSeconds,
    completed: completed ?? false
  };

  return next();
}

router.post(
  "/sessions",
  requireAuth,
  requireRoles("customer", "admin"),
  async (req, res, next) => {
    try {
      const { contentId, deviceId } = req.body ?? {};

      if (
        !validUuid(contentId) ||
        typeof deviceId !== "string" ||
        !deviceId.trim() ||
        deviceId.trim().length > 200
      ) {
        return fail(
          res, 400, "VALIDATION_ERROR",
          "A valid contentId and deviceId of 1-200 characters are required.",
          req.requestId
        );
      }

      const entitlement = await query(
        `SELECT id, plan_code
           FROM subscriptions
          WHERE user_id = $1
            AND status IN ('active', 'trialing')
            AND starts_at <= NOW()
            AND ends_at > NOW()
          ORDER BY ends_at DESC
          LIMIT 1`,
        [req.user.id]
      );

      if (!entitlement.rows.length) {
        return fail(
          res, 403, "SUBSCRIPTION_REQUIRED",
          "An active subscription is required for playback.",
          req.requestId
        );
      }

      const content = await query(
        `SELECT id, title, duration_seconds
           FROM content
          WHERE id = $1 AND status = 'published'
          LIMIT 1`,
        [contentId]
      );

      if (!content.rows.length) {
        return fail(
          res, 404, "CONTENT_NOT_AVAILABLE",
          "Published content was not found.",
          req.requestId
        );
      }

      const asset = await query(
        `SELECT id, asset_type, mime_type
           FROM media_assets
          WHERE content_id = $1
            AND asset_type IN ('source', 'rendition')
          ORDER BY CASE WHEN asset_type = 'rendition' THEN 0 ELSE 1 END
          LIMIT 1`,
        [contentId]
      );

      if (!asset.rows.length) {
        return fail(
          res, 409, "MEDIA_NOT_READY",
          "No playable media asset is available for this content.",
          req.requestId
        );
      }

      await query(
        `UPDATE playback_sessions
            SET status = 'expired'
          WHERE user_id = $1
            AND status = 'active'
            AND expires_at <= NOW()`,
        [req.user.id]
      );

      const sessionResult = await query(
        `INSERT INTO playback_sessions
           (user_id, content_id, device_id, status, started_at, expires_at)
         VALUES ($1, $2, $3, 'active', NOW(), NOW() + INTERVAL '4 hours')
         RETURNING id, user_id, content_id, device_id, status,
                   started_at, expires_at`,
        [req.user.id, contentId, deviceId.trim()]
      );

      const session = sessionResult.rows[0];

      const playbackToken = jwt.sign(
        {
          sub: req.user.id,
          sessionId: session.id,
          contentId,
          purpose: "playback"
        },
        getPlaybackSecret(),
        {
          algorithm: "HS256",
          issuer: "streamsphere-api",
          audience: "streamsphere-playback",
          expiresIn: "5m",
          jwtid: randomUUID()
        }
      );

      return res.status(201).json({
        data: {
          session,
          content: content.rows[0],
          media: {
            assetId: asset.rows[0].id,
            assetType: asset.rows[0].asset_type,
            mimeType: asset.rows[0].mime_type
          },
          entitlement: {
            planCode: entitlement.rows[0].plan_code
          },
          playbackToken,
          playbackTokenExpiresInSeconds: 300
        },
        requestId: req.requestId
      });
    } catch (error) {
      return next(error);
    }
  }
);

router.get(
  "/sessions",
  requireAuth,
  requireRoles("customer", "admin"),
  async (req, res, next) => {
    try {
      const result = await query(
        `SELECT ps.id, ps.content_id, ps.device_id, ps.status,
                ps.started_at, ps.expires_at, c.title
           FROM playback_sessions ps
           JOIN content c ON c.id = ps.content_id
          WHERE ps.user_id = $1
          ORDER BY ps.started_at DESC
          LIMIT 100`,
        [req.user.id]
      );

      return res.json({
        data: result.rows,
        pagination: { limit: 100, returned: result.rows.length },
        requestId: req.requestId
      });
    } catch (error) {
      return next(error);
    }
  }
);

router.delete(
  "/sessions/:id",
  requireAuth,
  requireRoles("customer", "admin"),
  async (req, res, next) => {
    try {
      if (!validUuid(req.params.id)) {
        return fail(
          res, 400, "INVALID_SESSION_ID",
          "A valid playback session UUID is required.",
          req.requestId
        );
      }

      const result = await query(
        `UPDATE playback_sessions
            SET status = 'revoked'
          WHERE id = $1
            AND user_id = $2
            AND status = 'active'
          RETURNING id, status`,
        [req.params.id, req.user.id]
      );

      if (!result.rows.length) {
        return fail(
          res, 404, "SESSION_NOT_FOUND",
          "An active playback session belonging to this user was not found.",
          req.requestId
        );
      }

      return res.json({
        data: { session: result.rows[0], revoked: true },
        requestId: req.requestId
      });
    } catch (error) {
      return next(error);
    }
  }
);

router.put(
  "/sessions/:id/progress",
  requireAuth,
  requireRoles("customer", "admin"),
  validateProgress,
  async (req, res, next) => {
    try {
      if (!validUuid(req.params.id)) {
        return fail(
          res, 400, "INVALID_SESSION_ID",
          "A valid playback session UUID is required.",
          req.requestId
        );
      }

      const sessionResult = await query(
        `SELECT ps.id, ps.content_id, c.duration_seconds
           FROM playback_sessions ps
           JOIN content c ON c.id = ps.content_id
          WHERE ps.id = $1
            AND ps.user_id = $2
            AND ps.status = 'active'
            AND ps.expires_at > NOW()
            AND c.status = 'published'
          LIMIT 1`,
        [req.params.id, req.user.id]
      );

      if (!sessionResult.rows.length) {
        return fail(
          res, 404, "ACTIVE_SESSION_NOT_FOUND",
          "An active, unexpired playback session belonging to this user was not found.",
          req.requestId
        );
      }

      const session = sessionResult.rows[0];
      const { positionSeconds, completed } = req.progress;

      if (
        session.duration_seconds !== null &&
        positionSeconds > session.duration_seconds
      ) {
        return fail(
          res, 400, "INVALID_PLAYBACK_POSITION",
          "Playback position cannot exceed the content duration.",
          req.requestId
        );
      }

      const history = await query(
        `INSERT INTO watch_history
           (user_id, content_id, position_seconds, completed, updated_at)
         VALUES ($1, $2, $3, $4, NOW())
         ON CONFLICT (user_id, content_id)
         DO UPDATE SET
           position_seconds = EXCLUDED.position_seconds,
           completed = watch_history.completed OR EXCLUDED.completed,
           updated_at = NOW()
         RETURNING id, user_id, content_id, position_seconds,
                   completed, updated_at`,
        [req.user.id, session.content_id, positionSeconds, completed]
      );

      return res.json({
        data: { history: history.rows[0] },
        requestId: req.requestId
      });
    } catch (error) {
      return next(error);
    }
  }
);

router.get(
  "/history",
  requireAuth,
  requireRoles("customer", "admin"),
  async (req, res, next) => {
    try {
      const limit = Number(req.query.limit ?? 20);
      const offset = Number(req.query.offset ?? 0);

      if (
        !Number.isInteger(limit) || limit < 1 || limit > 100 ||
        !Number.isInteger(offset) || offset < 0
      ) {
        return fail(
          res, 400, "VALIDATION_ERROR",
          "limit must be 1-100 and offset must be a non-negative integer.",
          req.requestId
        );
      }

      const result = await query(
        `SELECT wh.id, wh.content_id, wh.position_seconds,
                wh.completed, wh.updated_at,
                c.title, c.category, c.content_type, c.duration_seconds
           FROM watch_history wh
           JOIN content c ON c.id = wh.content_id
          WHERE wh.user_id = $1
          ORDER BY wh.updated_at DESC
          LIMIT $2 OFFSET $3`,
        [req.user.id, limit, offset]
      );

      return res.json({
        data: result.rows,
        pagination: {
          limit,
          offset,
          returned: result.rows.length
        },
        requestId: req.requestId
      });
    } catch (error) {
      return next(error);
    }
  }
);

export default router;