import "server-only";
import { db } from "./db";

export async function getSettings() {
  return db.settings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
}

export type VotingState = { open: boolean; reason?: string; closesAt: Date | null };

export async function getVotingState(): Promise<VotingState> {
  const s = await getSettings();
  if (!s.votingOpen) return { open: false, reason: "Voting is currently closed.", closesAt: s.closesAt };
  if (s.closesAt && s.closesAt.getTime() <= Date.now()) {
    return { open: false, reason: "Voting has ended.", closesAt: s.closesAt };
  }
  return { open: true, closesAt: s.closesAt };
}
