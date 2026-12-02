import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

import { createApp } from "../src/app.ts";
import { prisma } from "../src/prisma/client.ts";

const email = `ratings-${crypto.randomUUID()}@test.local`;
const password = "Passw0rd!";
const movie = "/movies/movie/999999001";

let server: Server;
let baseUrl: string;
let token: string;

function api(path: string, init: RequestInit = {}, auth = true): Promise<Response> {
  return fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(auth ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
}

beforeAll(async () => {
  server = createApp({ corsOrigins: [] }).listen(0);
  baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;

  const body = JSON.stringify({ email, password, confirm_password: password });
  await api("/auth/register", { method: "POST", body }, false);
  const res = await api("/auth/login", { method: "POST", body }, false);
  token = ((await res.json()) as { token: string }).token;
});

afterAll(async () => {
  const user = await prisma.user.findUnique({ where: { email } });
  if (user) {
    await prisma.$transaction([
      prisma.rating.deleteMany({ where: { userId: user.id } }),
      prisma.watched.deleteMany({ where: { userId: user.id } }),
      prisma.favorite.deleteMany({ where: { userId: user.id } }),
      prisma.refreshToken.deleteMany({ where: { userId: user.id } }),
      prisma.user.delete({ where: { id: user.id } }),
    ]);
  }
  server.close();
});

describe("watched", () => {
  test("requires authentication", async () => {
    expect((await api(`${movie}/watched`, {}, false)).status).toBe(401);
  });

  test("is false for a movie never watched", async () => {
    const res = await api(`${movie}/watched`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ watched: false });
  });

  test("DELETE on a movie never watched returns 404", async () => {
    expect((await api(`${movie}/watched`, { method: "DELETE" })).status).toBe(404);
  });

  test("PUT marks as watched, idempotently", async () => {
    expect((await api(`${movie}/watched`, { method: "PUT" })).status).toBe(200);
    expect((await api(`${movie}/watched`, { method: "PUT" })).status).toBe(200);

    expect(await (await api(`${movie}/watched`)).json()).toEqual({ watched: true });
    const list = (await (await api("/me/watched")).json()) as unknown[];
    expect(list).toHaveLength(1);
  });

  test("DELETE unmarks", async () => {
    expect((await api(`${movie}/watched`, { method: "DELETE" })).status).toBe(204);
    expect(await (await api(`${movie}/watched`)).json()).toEqual({ watched: false });
  });

  test("rejects an invalid type", async () => {
    expect((await api("/movies/book/1/watched")).status).toBe(422);
  });
});

describe("rating", () => {
  test("requires authentication", async () => {
    const res = await api(`${movie}/rating`, { method: "PUT", body: '{"rating":3}' }, false);
    expect(res.status).toBe(401);
  });

  test("is null for an unrated movie", async () => {
    expect(await (await api(`${movie}/rating`)).json()).toEqual({ rating: null });
  });

  test.each([0, 6, 3.5, "abc"])("rejects rating %p", async (rating) => {
    const res = await api(`${movie}/rating`, {
      method: "PUT",
      body: JSON.stringify({ rating }),
    });
    expect(res.status).toBe(422);
  });

  test("PUT rates, updates without duplicates, and marks as watched", async () => {
    let res = await api(`${movie}/rating`, { method: "PUT", body: '{"rating":3}' });
    expect(res.status).toBe(200);
    res = await api(`${movie}/rating`, { method: "PUT", body: '{"rating":5}' });
    expect(((await res.json()) as { rating: number }).rating).toBe(5);

    expect(await (await api(`${movie}/rating`)).json()).toEqual({ rating: 5 });
    expect((await (await api("/me/ratings")).json()) as unknown[]).toHaveLength(1);
    expect(await (await api(`${movie}/watched`)).json()).toEqual({ watched: true });
  });

  test("DELETE removes the rating, then 404", async () => {
    expect((await api(`${movie}/rating`, { method: "DELETE" })).status).toBe(204);
    expect((await api(`${movie}/rating`, { method: "DELETE" })).status).toBe(404);
    expect(await (await api(`${movie}/rating`)).json()).toEqual({ rating: null });
  });
});
