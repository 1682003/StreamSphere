import { Router } from "express";
import { registerSchema, loginSchema, refreshSchema } from "../validators/auth.js";
import {
  registerUser,
  loginUser,
  rotateRefreshToken,
  revokeRefreshToken,
  getUserById
} from "../services/auth-service.js";
import { requireAuth } from "../middleware/authenticate.js";

const router = Router();

function validationError(res, parsed, requestId) {
  return res.status(400).json({
    error: {
      code: "VALIDATION_ERROR",
      message: "The request body is invalid.",
      details: parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message
      })),
      requestId
    }
  });
}

router.post("/register", async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);

    if (!parsed.success) {
      return validationError(res, parsed, req.requestId);
    }

    const result = await registerUser(parsed.data);
    return res.status(201).json({ data: result, requestId: req.requestId });
  } catch (error) {
    return next(error);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      return validationError(res, parsed, req.requestId);
    }

    const result = await loginUser(parsed.data);
    return res.json({ data: result, requestId: req.requestId });
  } catch (error) {
    return next(error);
  }
});

router.post("/refresh", async (req, res, next) => {
  try {
    const parsed = refreshSchema.safeParse(req.body);

    if (!parsed.success) {
      return validationError(res, parsed, req.requestId);
    }

    const result = await rotateRefreshToken(parsed.data.refreshToken);
    return res.json({ data: result, requestId: req.requestId });
  } catch (error) {
    return next(error);
  }
});

router.post("/logout", async (req, res, next) => {
  try {
    const parsed = refreshSchema.safeParse(req.body);

    if (!parsed.success) {
      return validationError(res, parsed, req.requestId);
    }

    await revokeRefreshToken(parsed.data.refreshToken);
    return res.json({
      data: { loggedOut: true },
      requestId: req.requestId
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = await getUserById(req.user.id);

    if (!user || user.status !== "active") {
      return res.status(401).json({
        error: {
          code: "ACCOUNT_UNAVAILABLE",
          message: "The account is unavailable.",
          requestId: req.requestId
        }
      });
    }

    return res.json({
      data: {
        id: user.id,
        email: user.email,
        role: user.role,
        createdAt: user.created_at
      },
      requestId: req.requestId
    });
  } catch (error) {
    return next(error);
  }
});

export default router;