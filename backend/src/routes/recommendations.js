import { Router } from "express";
import { requireAuth } from "../middleware/authenticate.js";

const router = Router();

router.get("/", requireAuth, async (req, res, next) => {
  try {
    const rawLimit = req.query.limit ?? "10";
    const limit = Number(rawLimit);

    if (
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 30
    ) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "limit must be an integer between 1 and 30.",
          requestId: req.requestId
        }
      });
    }

    const serviceUrl = (
      process.env.RECOMMENDATION_SERVICE_URL ||
      "http://127.0.0.1:18020"
    ).replace(/\/+$/, "");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    try {
      const response = await fetch(
        `${serviceUrl}/v1/recommendations/me?limit=${limit}`,
        {
          method: "GET",
          headers: {
            Authorization: req.get("authorization"),
            Accept: "application/json",
            "X-Request-ID": req.requestId
          },
          signal: controller.signal
        }
      );

      const body = await response.json().catch(() => null);

      if (!response.ok) {
        const status = response.status === 401 ? 401 :
          response.status === 422 ? 502 :
          response.status === 503 ? 503 : 502;

        return res.status(status).json({
          error: {
            code: status === 503
              ? "RECOMMENDATION_SERVICE_UNAVAILABLE"
              : "RECOMMENDATION_REQUEST_FAILED",
            message: status === 503
              ? "Recommendations are temporarily unavailable."
              : "The recommendation request could not be completed.",
            requestId: req.requestId
          }
        });
      }

      return res.json({
        ...body,
        requestId: req.requestId
      });
    } finally {
      clearTimeout(timeout);
    }
  } catch (error) {
    if (error.name === "AbortError" || error.name === "TimeoutError") {
      return res.status(503).json({
        error: {
          code: "RECOMMENDATION_SERVICE_TIMEOUT",
          message: "The recommendation service did not respond in time.",
          requestId: req.requestId
        }
      });
    }

    if (error.cause || error.code === "ECONNREFUSED") {
      return res.status(503).json({
        error: {
          code: "RECOMMENDATION_SERVICE_UNAVAILABLE",
          message: "Recommendations are temporarily unavailable.",
          requestId: req.requestId
        }
      });
    }

    return next(error);
  }
});

export default router;
