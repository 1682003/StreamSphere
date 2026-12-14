import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../src/app.js";

describe("StreamSphere API foundation", () => {
  it("returns API health", async () => {
    const response = await request(app).get("/api/v1/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
    expect(response.body.service).toBe("streamsphere-api");
    expect(response.headers["x-request-id"]).toBeTruthy();
  });

  it("preserves a valid incoming request ID", async () => {
    const response = await request(app)
      .get("/api/v1/health")
      .set("x-request-id", "assessment02-test-001");

    expect(response.headers["x-request-id"]).toBe("assessment02-test-001");
  });

  it("replaces an invalid incoming request ID", async () => {
    const response = await request(app)
      .get("/api/v1/health")
      .set("x-request-id", "invalid request id!");

    expect(response.status).toBe(200);
    expect(response.headers["x-request-id"]).not.toBe("invalid request id!");
  });

  it("returns a consistent 404 response", async () => {
    const response = await request(app).get("/api/v1/not-a-route");

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
    expect(response.body.error.requestId).toBeTruthy();
  });

  it("rejects invalid catalog pagination", async () => {
    const response = await request(app)
      .get("/api/v1/catalog?page=-1");

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects excessive catalog page size", async () => {
    const response = await request(app)
      .get("/api/v1/catalog?limit=500");

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("reports readiness as unavailable when database is not configured", async () => {
    if (process.env.DATABASE_URL) {
      return;
    }

    const response = await request(app).get("/api/v1/ready");

    expect(response.status).toBe(503);
    expect(response.body.status).toBe("not_ready");
  });
});
describe("Resource API routes", () => {
  it("rejects unsupported resource names", async () => {
    const response = await request(app).get("/api/v1/resources/not-a-resource");

    expect(response.status).toBe(404);
    expect(response.body.code).toBe("RESOURCE_NOT_FOUND");
  });

  it("rejects invalid pagination limits", async () => {
    const response = await request(app)
      .get("/api/v1/resources/media-assets?limit=500");

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ERROR");
  });

  it("rejects negative pagination offsets", async () => {
    const response = await request(app)
      .get("/api/v1/resources/media-assets?offset=-1");

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ERROR");
  });

  it("rejects malformed resource UUIDs", async () => {
    const response = await request(app)
      .get("/api/v1/resources/media-assets/not-a-uuid");

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("INVALID_RESOURCE_ID");
  });

  it("protects media assets from unauthenticated access", async () => {
    const response = await request(app)
      .get("/api/v1/resources/media-assets");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTHENTICATION_REQUIRED");
  });

  it("blocks unauthenticated catalog creation", async () => {
    const response = await request(app)
      .post("/api/v1/catalog")
      .send({
        title: "Unauthorized assessment test",
        category: "Testing"
      });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTHENTICATION_REQUIRED");
  });
});
