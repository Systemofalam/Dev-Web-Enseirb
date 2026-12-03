import { afterAll, beforeEach, describe, expect, test } from "bun:test";

import { NotFoundError } from "../src/errors/index.ts";
import { prisma } from "../src/prisma/client.ts";
import {
  deleteRating,
  getUserRating,
  getUserRatings,
  rateMovie,
} from "../src/services/ratings.service.ts";
import {
  getWatchedMovies,
  isWatched,
  markAsWatched,
  unmarkAsWatched,
} from "../src/services/watched.service.ts";

const userIds: string[] = [];
const tmdbIds: number[] = [];

async function createUser(): Promise<string> {
  const user = await prisma.user.create({
    data: { email: `rw-service-${crypto.randomUUID()}@test.local`, password: "x" },
  });
  userIds.push(user.id);
  return user.id;
}

function newTmdbId(): number {
  const id = 900_000_000 + Math.floor(Math.random() * 99_999_999);
  tmdbIds.push(id);
  return id;
}

let alice: string;
let bob: string;

beforeEach(async () => {
  alice = await createUser();
  bob = await createUser();
});

afterAll(async () => {
  await prisma.$transaction([
    prisma.rating.deleteMany({ where: { userId: { in: userIds } } }),
    prisma.watched.deleteMany({ where: { userId: { in: userIds } } }),
    prisma.user.deleteMany({ where: { id: { in: userIds } } }),
    prisma.contract.deleteMany({ where: { tmdbId: { in: tmdbIds } } }),
  ]);
  await prisma.$disconnect();
});

describe("watched service", () => {
  test("is false when the movie has no contract yet", async () => {
    expect(await isWatched(alice, newTmdbId(), "movie")).toBe(false);
  });

  test("is false for a user who did not watch a movie another user watched", async () => {
    const tmdbId = newTmdbId();
    await markAsWatched(alice, tmdbId, "movie");

    expect(await isWatched(alice, tmdbId, "movie")).toBe(true);
    expect(await isWatched(bob, tmdbId, "movie")).toBe(false);
    await expect(unmarkAsWatched(bob, tmdbId, "movie")).rejects.toBeInstanceOf(NotFoundError);
  });

  test("keeps movies and tv shows with the same TMDB id apart", async () => {
    const tmdbId = newTmdbId();
    await markAsWatched(alice, tmdbId, "tv");

    expect(await isWatched(alice, tmdbId, "tv")).toBe(true);
    expect(await isWatched(alice, tmdbId, "movie")).toBe(false);
  });

  test("marking twice keeps a single entry", async () => {
    const tmdbId = newTmdbId();
    const first = await markAsWatched(alice, tmdbId, "movie");
    const second = await markAsWatched(alice, tmdbId, "movie");

    expect(second.id).toBe(first.id);
    expect(await prisma.watched.count({ where: { userId: alice } })).toBe(1);
  });

  test("lists only the user's entries, with their contract", async () => {
    const tmdbId = newTmdbId();
    await markAsWatched(alice, tmdbId, "movie");
    await markAsWatched(bob, newTmdbId(), "movie");

    const list = await getWatchedMovies(alice);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ userId: alice, contract: { tmdbId, type: "movie" } });
  });

  test("unmark reports a missing entry as not found with a dedicated code", async () => {
    await expect(unmarkAsWatched(alice, newTmdbId(), "movie")).rejects.toMatchObject({
      status: 404,
      code: "WATCHED_NOT_FOUND",
    });
  });
});

describe("ratings service", () => {
  test("is null when the movie has no contract yet", async () => {
    expect(await getUserRating(alice, newTmdbId(), "movie")).toBeNull();
  });

  test("ratings are per user", async () => {
    const tmdbId = newTmdbId();
    await rateMovie(alice, tmdbId, "movie", 4);
    await rateMovie(bob, tmdbId, "movie", 2);

    expect((await getUserRating(alice, tmdbId, "movie"))?.rating).toBe(4);
    expect((await getUserRating(bob, tmdbId, "movie"))?.rating).toBe(2);
  });

  test("is null for a user who did not rate a movie another user rated", async () => {
    const tmdbId = newTmdbId();
    await rateMovie(alice, tmdbId, "movie", 4);

    expect(await getUserRating(bob, tmdbId, "movie")).toBeNull();
    await expect(deleteRating(bob, tmdbId, "movie")).rejects.toBeInstanceOf(NotFoundError);
    expect((await getUserRating(alice, tmdbId, "movie"))?.rating).toBe(4);
  });

  test("re-rating updates the same row", async () => {
    const tmdbId = newTmdbId();
    const first = await rateMovie(alice, tmdbId, "movie", 1);
    const second = await rateMovie(alice, tmdbId, "movie", 5);

    expect(second.id).toBe(first.id);
    expect(second.rating).toBe(5);
    expect(await prisma.rating.count({ where: { userId: alice } })).toBe(1);
  });

  test("rating marks as watched, and deleting the rating keeps it watched", async () => {
    const tmdbId = newTmdbId();
    await rateMovie(alice, tmdbId, "tv", 3);
    expect(await isWatched(alice, tmdbId, "tv")).toBe(true);

    await deleteRating(alice, tmdbId, "tv");
    expect(await getUserRating(alice, tmdbId, "tv")).toBeNull();
    expect(await isWatched(alice, tmdbId, "tv")).toBe(true);
  });

  test("lists only the user's ratings, with their contract", async () => {
    const tmdbId = newTmdbId();
    await rateMovie(alice, tmdbId, "movie", 5);
    await rateMovie(bob, newTmdbId(), "movie", 1);

    const list = await getUserRatings(alice);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ rating: 5, contract: { tmdbId, type: "movie" } });
  });

  test("delete reports a missing rating as not found with a dedicated code", async () => {
    await expect(deleteRating(alice, newTmdbId(), "movie")).rejects.toMatchObject({
      status: 404,
      code: "RATING_NOT_FOUND",
    });
  });
});
