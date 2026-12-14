import { randomUUID } from "node:crypto";

export function requestContext(req, res, next) {
  const incoming = req.get("x-request-id");
  const requestId =
    incoming && /^[a-zA-Z0-9._-]{1,100}$/.test(incoming)
      ? incoming
      : randomUUID();

  req.requestId = requestId;
  res.setHeader("x-request-id", requestId);
  next();
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "The requested API resource was not found.",
      requestId: req.requestId
    }
  });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const status = Number.isInteger(error.statusCode)
    ? error.statusCode
    : 500;

  const safeMessage =
    status >= 500
      ? "An unexpected server error occurred."
      : error.message;

  if (status >= 500) {
    req.log?.error({ err: error, requestId: req.requestId }, "Request failed");
  }

  res.status(status).json({
    error: {
      code: error.code || "INTERNAL_ERROR",
      message: safeMessage,
      requestId: req.requestId
    }
  });
}