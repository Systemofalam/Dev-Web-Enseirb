import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

import { createApp } from "../src/app.ts";
import { prisma } from "../src/prisma/client.ts";

const email = `ratings-${crypto.randomUUID()}@test.local`;
const password = "Passw0rd!";
const tmdbIds: number[] = [];

/** Each test gets its own movie so tests do not depend on each other's state. */
function newMovie(): { id: number; path: string } {
  const id = 800_000_000 + Math.floor(Math.random() * 99_999_999);
  tmdbIds.push(id);
  return { id, path: `/movies/movie/${id}` };
}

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
  await prisma.contract.deleteMany({ where: { tmdbId: { in: tmdbIds } } });
  server.close();
});

describe("watched", () => {
  test("requires authentication", async () => {
    expect((await api(`${newMovie().path}/watched`, {}, false)).status).toBe(401);
  });

  test("is false for a movie never watched", async () => {
    const res = await api(`${newMovie().path}/watched`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ watched: false });
  });

  test("DELETE on a movie never watched returns 404", async () => {
    expect((await api(`${newMovie().path}/watched`, { method: "DELETE" })).status).toBe(404);
  });

  test("PUT marks as watched, idempotently", async () => {
    const { path } = newMovie();
    expect((await api(`${path}/watched`, { method: "PUT" })).status).toBe(200);
    expect((await api(`${path}/watched`, { method: "PUT" })).status).toBe(200);

    expect(await (await api(`${path}/watched`)).json()).toEqual({ watched: true });
    const list = (await (await api("/me/watched")).json()) as { contract_id: string }[];
    const ids = list.map((entry) => entry.contract_id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("DELETE unmarks", async () => {
    const { path } = newMovie();
    await api(`${path}/watched`, { method: "PUT" });
    expect((await api(`${path}/watched`, { method: "DELETE" })).status).toBe(204);
    expect(await (await api(`${path}/watched`)).json()).toEqual({ watched: false });
  });

  test("rejects an invalid type", async () => {
    expect((await api("/movies/book/1/watched")).status).toBe(422);
  });
});

describe("rating", () => {
  test("requires authentication", async () => {
    const res = await api(
      `${newMovie().path}/rating`,
      { method: "PUT", body: '{"rating":3}' },
      false,
    );
    expect(res.status).toBe(401);
  });

  test("is null for an unrated movie", async () => {
    expect(await (await api(`${newMovie().path}/rating`)).json()).toEqual({ rating: null });
  });

  test.each([0, 6, 3.5, "abc"])("rejects rating %p", async (rating) => {
    const res = await api(`${newMovie().path}/rating`, {
      method: "PUT",
      body: JSON.stringify({ rating }),
    });
    expect(res.status).toBe(422);
  });

  test("PUT rating without a body is rejected", async () => {
    expect((await api(`${newMovie().path}/rating`, { method: "PUT" })).status).toBe(422);
  });

  test("PUT rates, updates without duplicates, and marks as watched", async () => {
    const { path } = newMovie();
    let res = await api(`${path}/rating`, { method: "PUT", body: '{"rating":3}' });
    expect(res.status).toBe(200);
    res = await api(`${path}/rating`, { method: "PUT", body: '{"rating":5}' });
    expect(((await res.json()) as { rating: number }).rating).toBe(5);

    expect(await (await api(`${path}/rating`)).json()).toEqual({ rating: 5 });
    expect(await (await api(`${path}/watched`)).json()).toEqual({ watched: true });
  });

  test("DELETE removes the rating, then 404", async () => {
    const { path } = newMovie();
    await api(`${path}/rating`, { method: "PUT", body: '{"rating":2}' });
    expect((await api(`${path}/rating`, { method: "DELETE" })).status).toBe(204);
    expect((await api(`${path}/rating`, { method: "DELETE" })).status).toBe(404);
    expect(await (await api(`${path}/rating`)).json()).toEqual({ rating: null });
  });
});

describe("profile lists", () => {
  test.each(["/me/watched", "/me/ratings"])("%s requires authentication", async (path) => {
    expect((await api(path, {}, false)).status).toBe(401);
  });

  test("/me/ratings returns the rating with its movie", async () => {
    const { id, path } = newMovie();
    await api(`${path}/rating`, { method: "PUT", body: '{"rating":4}' });
    const list = (await (await api("/me/ratings")).json()) as Record<string, unknown>[];

    expect(list).toContainEqual(
      expect.objectContaining({ rating: 4, contract: expect.objectContaining({ tmdb_id: id }) }),
    );
  });
});
