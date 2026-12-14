import { Router } from "express";
import { query } from "../config/database.js";
import { requireAuth } from "../middleware/authenticate.js";

const router = Router();

const RESOURCES = Object.freeze({
  "media-assets": {
    table: "media_assets",
    access: "editor",
    hasId: true
  },
  "processing-jobs": {
    table: "processing_jobs",
    access: "editor",
    hasId: true
  },
  "subscriptions": {
    table: "subscriptions",
    access: "owner",
    hasId: true
  },
  "playlists": {
    table: "playlists",
    access: "owner",
    hasId: true
  },
  "watch-history": {
    table: "watch_history",
    access: "owner",
    hasId: true
  },
  "playback-sessions": {
    table: "playback_sessions",
    access: "owner",
    hasId: true
  },
  "playlist-items": {
    table: "playlist_items",
    access: "playlist-owner",
    hasId: false
  }
});

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function sendError(res, status, code, message, requestId) {
  return res.status(status).json({
    code,
    message,
    requestId,
    error: { code, message, requestId }
  });
}

function validateResource(req, res, next) {
  const config = RESOURCES[req.params.resource];

  if (!config) {
    return sendError(
      res, 404, "RESOURCE_NOT_FOUND",
      "Requested resource is not supported.", req.requestId
    );
  }

  req.resourceConfig = config;
  return next();
}

function validatePagination(req, res, next) {
  const limit = Number(req.query.limit ?? 20);
  const offset = Number(req.query.offset ?? 0);

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    return sendError(
      res, 400, "VALIDATION_ERROR",
      "limit must be an integer between 1 and 100.", req.requestId
    );
  }

  if (!Number.isInteger(offset) || offset < 0) {
    return sendError(
      res, 400, "VALIDATION_ERROR",
      "offset must be a non-negative integer.", req.requestId
    );
  }

  req.pagination = { limit, offset };
  return next();
}

function validateUuid(value) {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

function authorizeResource(req, res, next) {
  const config = req.resourceConfig;
  const role = req.user?.role;

  if (!role) {
    return sendError(
      res, 401, "AUTHENTICATION_REQUIRED",
      "Authentication is required.", req.requestId
    );
  }

  if (config.access === "editor" &&
      !["content_editor", "admin"].includes(role)) {
    return sendError(
      res, 403, "FORBIDDEN",
      "Content editor or administrator access is required.",
      req.requestId
    );
  }

  if (config.access === "owner" &&
      !["customer", "admin"].includes(role)) {
    return sendError(
      res, 403, "FORBIDDEN",
      "This resource is not available to your role.",
      req.requestId
    );
  }

  if (config.access === "playlist-owner" &&
      !["customer", "admin"].includes(role)) {
    return sendError(
      res, 403, "FORBIDDEN",
      "Playlist access is not available to your role.",
      req.requestId
    );
  }

  return next();
}

function ownerClause(req, alias = "") {
  if (req.user.role === "admin") {
    return { sql: "", params: [] };
  }

  const column = alias ? `${alias}.user_id` : "user_id";
  return {
    sql: ` WHERE ${column} = $1`,
    params: [req.user.id]
  };
}

router.get(
  "/:resource",
  validateResource,
  validatePagination,
  requireAuth,
  authorizeResource,
  async (req, res, next) => {
    try {
      const { limit, offset } = req.pagination;
      const config = req.resourceConfig;
      let result;

      if (config.access === "owner") {
        const owner = ownerClause(req);

        result = await query(
          `SELECT * FROM ${config.table}${owner.sql}
           ORDER BY created_at DESC
           LIMIT $${owner.params.length + 1}
           OFFSET $${owner.params.length + 2}`,
          [...owner.params, limit, offset]
        );
      } else if (config.access === "playlist-owner") {
        const owner = req.user.role === "admin"
          ? { sql: "", params: [] }
          : { sql: "WHERE p.user_id = $1", params: [req.user.id] };

        result = await query(
          `SELECT pi.*
             FROM playlist_items pi
             JOIN playlists p ON p.id = pi.playlist_id
             ${owner.sql}
            ORDER BY pi.added_at DESC
            LIMIT $${owner.params.length + 1}
            OFFSET $${owner.params.length + 2}`,
          [...owner.params, limit, offset]
        );
      } else {
        result = await query(
          `SELECT * FROM ${config.table}
           ORDER BY created_at DESC
           LIMIT $1 OFFSET $2`,
          [limit, offset]
        );
      }

      return res.json({
        status: "success",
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

// Playlist items use their actual composite key: playlist_id + content_id.
router.get(
  "/playlist-items/:playlistId/:contentId",
  requireAuth,
  (req, res, next) => {
    req.params.resource = "playlist-items";
    req.resourceConfig = RESOURCES["playlist-items"];
    return authorizeResource(req, res, next);
  },
  async (req, res, next) => {
    try {
      const { playlistId, contentId } = req.params;

      if (!validateUuid(playlistId) || !validateUuid(contentId)) {
        return sendError(
          res, 400, "INVALID_RESOURCE_ID",
          "Valid playlist and content UUIDs are required.",
          req.requestId
        );
      }

      const isAdmin = req.user.role === "admin";
      const params = [playlistId, contentId];

      let sql = `
        SELECT pi.*
          FROM playlist_items pi
          JOIN playlists p ON p.id = pi.playlist_id
         WHERE pi.playlist_id = $1
           AND pi.content_id = $2`;

      if (!isAdmin) {
        params.push(req.user.id);
        sql += " AND p.user_id = $3";
      }

      const result = await query(sql, params);

      if (!result.rows.length) {
        return sendError(
          res, 404, "RESOURCE_NOT_FOUND",
          "The requested playlist item does not exist.",
          req.requestId
        );
      }

      return res.json({
        status: "success",
        data: result.rows[0],
        requestId: req.requestId
      });
    } catch (error) {
      return next(error);
    }
  }
);

function validateResourceId(req, res, next) {
  const config = req.resourceConfig;

  if (!config.hasId) {
    return sendError(
      res, 400, "COMPOSITE_KEY_REQUIRED",
      "This resource requires its composite identifiers.",
      req.requestId
    );
  }

  if (!validateUuid(req.params.id)) {
    return sendError(
      res, 400, "INVALID_RESOURCE_ID",
      "A valid UUID resource ID is required.",
      req.requestId
    );
  }

  return next();
}

router.get(
  "/:resource/:id",
  validateResource,
  validateResourceId,
  requireAuth,
  authorizeResource,
  async (req, res, next) => {
    try {
      const config = req.resourceConfig;

      if (!config.hasId) {
        return sendError(
          res, 400, "COMPOSITE_KEY_REQUIRED",
          "This resource requires its composite identifiers.",
          req.requestId
        );
      }

      if (!validateUuid(req.params.id)) {
        return sendError(
          res, 400, "INVALID_RESOURCE_ID",
          "A valid UUID resource ID is required.",
          req.requestId
        );
      }

      const params = [req.params.id];
      let sql = `SELECT * FROM ${config.table} WHERE id = $1`;

      if (config.access === "owner" && req.user.role !== "admin") {
        params.push(req.user.id);
        sql += " AND user_id = $2";
      }

      sql += " LIMIT 1";

      const result = await query(sql, params);

      if (!result.rows.length) {
        return sendError(
          res, 404, "RESOURCE_NOT_FOUND",
          "The requested record does not exist.",
          req.requestId
        );
      }

      return res.json({
        status: "success",
        data: result.rows[0],
        requestId: req.requestId
      });
    } catch (error) {
      return next(error);
    }
  }
);

export default router;