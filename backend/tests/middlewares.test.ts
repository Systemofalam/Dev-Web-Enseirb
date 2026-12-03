import { describe, expect, spyOn, test } from "bun:test";

import express from "express";
import request from "supertest";

import { createApp } from "../src/app.ts";
import { logger } from "../src/logger.ts";
import { requireAuth } from "../src/middlewares/auth.middleware.ts";
import { caseConverter } from "../src/middlewares/case-converter.middleware.ts";
import { errorHandler, notFoundHandler } from "../src/middlewares/error.middleware.ts";

describe("auth middleware", () => {
  const app = express();
  app.get("/private", requireAuth, (req, res) => res.json({ userId: req.user?.id }));
  app.use(errorHandler);

  test("rejects requests without a bearer token", async () => {
    const response = await request(app).get("/private");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("MISSING_TOKEN");
  });

  test("rejects invalid bearer tokens", async () => {
    const response = await request(app).get("/private").set("Authorization", "Bearer invalid");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_TOKEN");
  });
});

describe("validation and error middleware", () => {
  test("returns validation details for invalid request bodies", async () => {
    const app = createApp({ corsOrigins: [] });
    const response = await request(app)
      .post("/auth/register")
      .send({ email: "not-an-email", password: "short", confirmPassword: "different" });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.message).toContain("email");
  });

  test("returns a client error for malformed JSON", async () => {
    const app = express();
    app.use(express.json());
    app.post("/body", (_req, res) => res.sendStatus(204));
    app.use(errorHandler);

    const response = await request(app)
      .post("/body")
      .set("Content-Type", "application/json")
      .send('{"broken":');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_JSON");
  });

  test("converts snake_case request keys and response keys", async () => {
    const app = express();
    app.use(express.json());
    app.use(caseConverter);
    app.post("/echo", (req, res) => res.json({ requestBody: req.body, query: req.query }));

    const response = await request(app)
      .post("/echo?movie_type=tv")
      .send({ movie_id: 42, nested_value: { season_number: 3 } });

    expect(response.body).toEqual({
      request_body: { movie_id: 42, nested_value: { season_number: 3 } },
      query: { movie_type: "tv" },
    });
  });

  test("returns a not-found response for unknown routes", async () => {
    const app = express();
    app.use(notFoundHandler);
    app.use(errorHandler);

    const response = await request(app).get("/missing");

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("ROUTE_NOT_FOUND");
  });

  test("hides unexpected error details from clients", async () => {
    const logError = spyOn(logger, "error").mockImplementation(() => {});
    try {
      const app = express();
      app.get("/failure", () => {
        throw new Error("private diagnostic");
      });
      app.use(errorHandler);

      const response = await request(app).get("/failure");

      expect(response.status).toBe(500);
      expect(response.body.error).toEqual({
        message: "Internal server error",
        code: "INTERNAL_ERROR",
      });
      expect(logError).toHaveBeenCalled();
    } finally {
      logError.mockRestore();
    }
  });
});
