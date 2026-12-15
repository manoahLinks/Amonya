import "server-only";
import { db } from "./db";
import type { Category } from "@/generated/prisma/enums";

export const publicContestantSelect = {
  id: true,
  name: true,
  category: true,
  number: true,
  bio: true,
  hasPhoto: true,
  updatedAt: true,
} as const;

/** Public pages must never show vote counts, so `votes` is deliberately not selected. */
export function listContestants(category: Category) {
  return db.contestant.findMany({
    where: { active: true, category },
    select: publicContestantSelect,
    orderBy: { number: "asc" },
  });
}
