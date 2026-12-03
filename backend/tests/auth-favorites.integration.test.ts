import { afterAll, afterEach, describe, expect, test } from "bun:test";

import request from "supertest";

import { createApp } from "../src/app.ts";
import { prisma } from "../src/prisma/client.ts";

const app = createApp({ corsOrigins: [] });

let userId: string | undefined;
let tmdbId: number | undefined;

afterEach(async () => {
  if (userId) {
    await prisma.favorite.deleteMany({ where: { userId } });
    await prisma.refreshToken.deleteMany({ where: { userId } });
    await prisma.user.delete({ where: { id: userId } });
  }
  if (tmdbId !== undefined) {
    await prisma.contract.deleteMany({ where: { tmdbId, type: "movie" } });
  }
  userId = undefined;
  tmdbId = undefined;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("authentication and favorites integration", () => {
  test("registers, logs in, and adds a favorite", async () => {
    const email = `integration-${crypto.randomUUID()}@example.test`;
    const password = "correct horse battery staple";
    tmdbId = Number.parseInt(crypto.randomUUID().replaceAll("-", "").slice(0, 7), 16);

    const registration = await request(app).post("/auth/register").send({
      email,
      password,
      confirmPassword: password,
    });
    expect(registration.status).toBe(201);
    userId = registration.body.id;
    expect(registration.body).not.toHaveProperty("password");

    const login = await request(app).post("/auth/login").send({ email, password });
    expect(login.status).toBe(200);
    const accessToken = login.body.token as string;
    expect(accessToken).toBeString();

    const createdFavorite = await request(app)
      .post("/me/favorites")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ tmdbId, type: "movie" });
    expect(createdFavorite.status).toBe(201);

    const favorites = await request(app)
      .get("/me/favorites")
      .set("Authorization", `Bearer ${accessToken}`);
    expect(favorites.status).toBe(200);
    expect(favorites.body).toHaveLength(1);
    expect(favorites.body[0]).toMatchObject({
      id: createdFavorite.body.id,
      contract: { tmdb_id: tmdbId, type: "movie" },
    });
  });
});
