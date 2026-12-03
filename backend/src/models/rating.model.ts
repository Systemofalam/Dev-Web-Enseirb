import type { Contract, Rating } from "../../generated/prisma/client.ts";
import { prisma } from "../prisma/client.ts";

export type { Rating };
export type RatingWithContract = Rating & { contract: Contract };

export function listRatings(userId: string): Promise<RatingWithContract[]> {
  return prisma.rating.findMany({
    where: { userId },
    include: { contract: true },
    orderBy: { updatedAt: "desc" },
  });
}

export function findRating(userId: string, contractId: string): Promise<Rating | null> {
  return prisma.rating.findUnique({ where: { userId_contractId: { userId, contractId } } });
}

export function setRating(userId: string, contractId: string, rating: number): Promise<Rating> {
  return prisma.rating.upsert({
    where: { userId_contractId: { userId, contractId } },
    update: { rating },
    create: { userId, contractId, rating },
  });
}

export async function removeRating(userId: string, contractId: string): Promise<boolean> {
  const { count } = await prisma.rating.deleteMany({ where: { userId, contractId } });
  return count > 0;
}
