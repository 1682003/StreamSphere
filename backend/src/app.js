import recommendationsRouter from ".\/routes\/recommendations.js";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import pino from "pino";
import pinoHttp from "pino-http";

import { pool, checkDatabase } from "./config/database.js";
import { requestContext, notFoundHandler, errorHandler } from "./middleware/request-context.js";
import { requireAuth, requireRoles } from "./middleware/authenticate.js";
import { rateLimit } from "./middleware/rate-limit.js";
import catalogRoutes from "./routes/catalog.js";
import resourceRoutes from "./routes/resources.js";
import authRoutes from "./routes/auth.js";
import integrationRoutes from "./routes/integrations.js";
import playbackRoutes from "./routes/playback.js";

export const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "req.body.password",
      "req.body.refreshToken",
      "res.body.data.accessToken",
      "res.body.data.refreshToken"
    ],
    censor: "[REDACTED]"
  }
});

export const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin: (process.env.CORS_ORIGIN || "http://localhost:3000")
    .split(",")
    .map((value) => value.trim()),
  credentials: true
}));
app.use(express.json({ limit: "1mb" }));
app.use(requestContext);
app.use(pinoHttp({
  logger,
  customProps: (req) => ({ requestId: req.requestId })
}));

app.get("/api/v1/health", (req, res) => {
  res.json({
    status: "ok",
    service: "streamsphere-api",
    requestId: req.requestId
  });
});

app.get("/api/v1/ready", async (req, res, next) => {
  try {
    const database = await checkDatabase();

    if (!database.configured || !database.connected) {
      return res.status(503).json({
        status: "not_ready",
        database,
        requestId: req.requestId
      });
    }

    res.json({
      status: "ready",
      database,
      requestId: req.requestId
    });
  } catch (error) {
    next(error);
  }
});

app.use("/api/v1/auth", rateLimit({
  windowMs: 60_000,
  max: 20,
  keyPrefix: "auth"
}), authRoutes);

app.use("/api/v1/catalog", catalogRoutes);
app.use("/api/v1/resources", resourceRoutes);
app.use("/api/v1/recommendations", recommendationsRouter);
app.use("/api/v1/playback", playbackRoutes);
app.use("/api/v1/integrations", integrationRoutes);

app.get("/api/v1/admin/identity-check",
  requireAuth,
  requireRoles("admin"),
  (req, res) => {
    res.json({
      data: { authorized: true, role: req.user.role },
      requestId: req.requestId
    });
  }
);

app.use(notFoundHandler);
app.use(errorHandler);

export async function closeApplication() {
  if (pool) {
    await pool.end();
  }
}

