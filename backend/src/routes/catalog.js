import { Router } from "express";
import {
  catalogQuerySchema,
  contentCreateSchema
} from "../validators/catalog.js";
import {
  listCatalog,
  getPublishedContent,
  createContent
} from "../services/catalog-service.js";
import { requireAuth, requireRoles } from "../middleware/authenticate.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const parsed = catalogQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid catalog query parameters.",
          details: parsed.error.issues,
          requestId: req.requestId
        }
      });
    }

    const result = await listCatalog(parsed.data);

    return res.json({
      data: result.items,
      pagination: result.pagination,
      requestId: req.requestId
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const content = await getPublishedContent(req.params.id);

    if (!content) {
      return res.status(404).json({
        error: {
          code: "CONTENT_NOT_FOUND",
          message: "Published content was not found.",
          requestId: req.requestId
        }
      });
    }

    return res.json({ data: content, requestId: req.requestId });
  } catch (error) {
    return next(error);
  }
});

router.post("/", requireAuth, requireRoles("content_editor", "admin"), async (req, res, next) => {
  try {
    const parsed = contentCreateSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid content payload.",
          details: parsed.error.issues,
          requestId: req.requestId
        }
      });
    }

    const content = await createContent(parsed.data);
    return res.status(201).json({
      data: content,
      requestId: req.requestId
    });
  } catch (error) {
    return next(error);
  }
});

export default router;