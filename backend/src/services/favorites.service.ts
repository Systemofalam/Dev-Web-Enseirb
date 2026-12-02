import { NotFoundError } from "../errors/index.ts";
import {
  addFavorite,
  getOrCreateContract,
  listFavorite,
  removeFavorite,
  type Favorite,
  type FavoriteWithContract,
  type MovieType,
} from "../models/index.ts";

export function getFavoriteMovies(userId: string): Promise<FavoriteWithContract[]> {
  return listFavorite(userId);
}

export async function addMovieToFavorite(
  userId: string,
  tmdbId: number,
  type: MovieType,
): Promise<Favorite> {
  const contract = await getOrCreateContract(tmdbId, type);
  return addFavorite(userId, contract.id);
}

export async function removeMovieFromFavorite(userId: string, favoriteId: string): Promise<void> {
  if (!(await removeFavorite(userId, favoriteId))) {
    throw new NotFoundError("Favorite not found", "FAVORITE_NOT_FOUND");
  }
}
