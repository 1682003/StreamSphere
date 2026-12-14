import { z } from "zod";

export const catalogQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(60).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  sort: z.enum(["newest", "title"]).default("newest")
});

export const contentCreateSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(5000).default(""),
  category: z.string().trim().min(1).max(60),
  contentType: z.enum(["movie", "series", "documentary"]).default("movie"),
  releaseYear: z.number().int().min(1888).max(2100).optional(),
  durationSeconds: z.number().int().positive().max(86400).optional(),
  posterUrl: z.string().url().max(2048).optional(),
  status: z.enum(["draft", "published", "archived"]).default("draft")
});