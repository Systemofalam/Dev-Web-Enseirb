import type { Contract } from "../../generated/prisma/client.ts";
import { prisma } from "../prisma/client.ts";

export type { Contract };

export type MovieType = 'movie' | 'tv';

export function findContractByTmdbId(tmdbId: number, type: MovieType): Promise<Contract | null> {
  return prisma.contract.findUnique({ where: { tmdbId_type: { tmdbId, type } } });
}

export function getOrCreateContract(tmdbId: number, type: MovieType): Promise<Contract> {
  return prisma.contract.upsert({
    where: { tmdbId_type: { tmdbId, type } },
    update: {},
    create: { tmdbId, type },
  });
}
