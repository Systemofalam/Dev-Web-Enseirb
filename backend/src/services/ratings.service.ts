import { NotFoundError } from "@errors/index";
import { findContractByTmdbId, getOrCreateContract, type MovieType } from "@models/contract.model";
import {
  findRating,
  listRatings,
  removeRating,
  setRating,
  type Rating,
  type RatingWithContract,
} from "@models/rating.model";
import { addWatched } from "@models/watched.model";

/** Rating a movie also marks it as watched. */
export async function rateMovie(
  userId: string,
  tmdbId: number,
  type: MovieType,
  rating: number,
): Promise<Rating> {
  const contract = await getOrCreateContract(tmdbId, type);
  const saved = await setRating(userId, contract.id, rating);
  await addWatched(userId, contract.id);
  return saved;
}

export async function getUserRating(
  userId: string,
  tmdbId: number,
  type: MovieType,
): Promise<Rating | null> {
  const contract = await findContractByTmdbId(tmdbId, type);
  return contract ? findRating(userId, contract.id) : null;
}

export async function deleteRating(userId: string, tmdbId: number, type: MovieType): Promise<void> {
  const contract = await findContractByTmdbId(tmdbId, type);
  if (!contract || !(await removeRating(userId, contract.id))) {
    throw new NotFoundError("Rating not found", "RATING_NOT_FOUND");
  }
}

export function getUserRatings(userId: string): Promise<RatingWithContract[]> {
  return listRatings(userId);
}
