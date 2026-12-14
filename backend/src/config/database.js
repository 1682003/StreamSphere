import pg from "pg";

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL;

export const pool = connectionString
  ? new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
      application_name: "streamsphere-api"
    })
  : null;

if (pool) {
  pool.on("error", (error) => {
    console.error("Unexpected PostgreSQL pool error:", error.message);
  });
}

export async function query(text, params = []) {
  if (!pool) {
    const error = new Error("DATABASE_URL is not configured.");
    error.statusCode = 503;
    throw error;
  }

  return pool.query(text, params);
}

export async function checkDatabase() {
  if (!pool) {
    return {
      configured: false,
      connected: false
    };
  }

  try {
    await pool.query("SELECT 1");

    return {
      configured: true,
      connected: true
    };
  } catch (error) {
    return {
      configured: true,
      connected: false,
      reason: "DATABASE_CONNECTION_FAILED"
    };
  }
}