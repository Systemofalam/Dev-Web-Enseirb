import { NotFoundError } from "@errors/index";
import { findContractByTmdbId, getOrCreateContract, type MovieType } from "@models/contract.model";
import {
  addWatched,
  findWatched,
  listWatched,
  removeWatched,
  type Watched,
  type WatchedWithContract,
} from "@models/watched.model";

export async function markAsWatched(
  userId: string,
  tmdbId: number,
  type: MovieType,
): Promise<Watched> {
  const contract = await getOrCreateContract(tmdbId, type);
  return addWatched(userId, contract.id);
}

export async function unmarkAsWatched(
  userId: string,
  tmdbId: number,
  type: MovieType,
): Promise<void> {
  const contract = await findContractByTmdbId(tmdbId, type);
  if (!contract || !(await removeWatched(userId, contract.id))) {
    throw new NotFoundError("Watched entry not found", "WATCHED_NOT_FOUND");
  }
}

export async function isWatched(userId: string, tmdbId: number, type: MovieType): Promise<boolean> {
  const contract = await findContractByTmdbId(tmdbId, type);
  return contract !== null && (await findWatched(userId, contract.id)) !== null;
}

export function getWatchedMovies(userId: string): Promise<WatchedWithContract[]> {
  return listWatched(userId);
}
