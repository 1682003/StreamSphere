import { query } from "../config/database.js";

export async function listCatalog(filters) {
  const conditions = ["status = 'published'"];
  const params = [];

  if (filters.search) {
    params.push(`%${filters.search}%`);
    conditions.push(
      `(title ILIKE $${params.length} OR description ILIKE $${params.length})`
    );
  }

  if (filters.category) {
    params.push(filters.category);
    conditions.push(`category = $${params.length}`);
  }

  const where = conditions.join(" AND ");
  const offset = (filters.page - 1) * filters.limit;

  const countResult = await query(
    `SELECT COUNT(*)::int AS total FROM content WHERE ${where}`,
    params
  );

  const orderBy =
    filters.sort === "title"
      ? "title ASC"
      : "created_at DESC";

  const dataParams = [...params, filters.limit, offset];

  const dataResult = await query(
    `SELECT id, title, description, category, content_type,
            release_year, duration_seconds, poster_url, created_at
       FROM content
      WHERE ${where}
      ORDER BY ${orderBy}
      LIMIT $${params.length + 1}
      OFFSET $${params.length + 2}`,
    dataParams
  );

  return {
    items: dataResult.rows,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total: countResult.rows[0].total,
      totalPages: Math.ceil(countResult.rows[0].total / filters.limit)
    }
  };
}

export async function getPublishedContent(id) {
  const result = await query(
    `SELECT id, title, description, category, content_type,
            release_year, duration_seconds, poster_url, created_at
       FROM content
      WHERE id = $1 AND status = 'published'`,
    [id]
  );

  return result.rows[0] || null;
}

export async function createContent(data) {
  const result = await query(
    `INSERT INTO content
       (title, description, category, content_type, release_year,
        duration_seconds, poster_url, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     RETURNING id, title, description, category, content_type,
               release_year, duration_seconds, poster_url, status, created_at`,
    [
      data.title,
      data.description,
      data.category,
      data.contentType,
      data.releaseYear ?? null,
      data.durationSeconds ?? null,
      data.posterUrl ?? null,
      data.status
    ]
  );

  return result.rows[0];
}