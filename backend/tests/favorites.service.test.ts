import { afterAll, beforeEach, describe, expect, mock, test } from "bun:test";

import { NotFoundError } from "../src/errors/index.ts";

const userId = "user-1";
const contract = {
  id: "contract-1",
  tmdbId: 42,
  type: "movie",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};
const favorite = {
  id: "favorite-1",
  userId,
  contractId: contract.id,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};
const favoriteWithContract = { ...favorite, contract };

const modelMocks = {
  addFavorite: mock(async (_userId: string, _contractId: string) => favorite),
  getOrCreateContract: mock(async (_tmdbId: number, _type: "movie" | "tv") => contract),
  listFavorite: mock(async (_userId: string) => [favoriteWithContract]),
  removeFavorite: mock(async (_userId: string, _favoriteId: string) => true),
};

// mock.module is process-wide in Bun: keep every real export so other test files
// importing from models (e.g. createRefreshToken) still resolve, and restore afterwards.
const realModels = { ...(await import("../src/models/index.ts")) };
mock.module("../src/models/index.ts", () => ({ ...realModels, ...modelMocks }));
afterAll(() => {
  mock.module("../src/models/index.ts", () => realModels);
});

const { addMovieToFavorite, getFavoriteMovies, removeMovieFromFavorite } =
  await import("../src/services/favorites.service.ts");

beforeEach(() => {
  modelMocks.addFavorite.mockClear();
  modelMocks.getOrCreateContract.mockClear();
  modelMocks.listFavorite.mockClear();
  modelMocks.removeFavorite.mockClear();
  modelMocks.removeFavorite.mockResolvedValue(true);
});

describe("favorites service", () => {
  test("lists favorites for the requested user", async () => {
    await expect(getFavoriteMovies(userId)).resolves.toEqual([favoriteWithContract]);
    expect(modelMocks.listFavorite).toHaveBeenCalledWith(userId);
  });

  test("resolves the contract before adding it to favorites", async () => {
    await expect(addMovieToFavorite(userId, contract.tmdbId, "movie")).resolves.toEqual(favorite);
    expect(modelMocks.getOrCreateContract).toHaveBeenCalledWith(contract.tmdbId, "movie");
    expect(modelMocks.addFavorite).toHaveBeenCalledWith(userId, contract.id);
  });

  test("removes an existing favorite", async () => {
    await expect(removeMovieFromFavorite(userId, favorite.id)).resolves.toBeUndefined();
    expect(modelMocks.removeFavorite).toHaveBeenCalledWith(userId, favorite.id);
  });

  test("reports a missing favorite as not found", async () => {
    modelMocks.removeFavorite.mockResolvedValue(false);

    await expect(removeMovieFromFavorite(userId, favorite.id)).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });
});
