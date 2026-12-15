import "server-only";
import crypto from "node:crypto";
import { db } from "./db";
import { verifyTransaction } from "./paystack";

export function newReference() {
  return `AMO-${Date.now().toString(36)}-${crypto.randomBytes(5).toString("hex")}`.toUpperCase();
}

export type SettleResult =
  | { state: "not_found" }
  | { state: "paid"; votes: number; contestantId: string }
  | { state: "pending" }
  | { state: "failed"; reason: string };

/**
 * Confirms an order with Paystack and, if it is paid, counts its votes.
 *
 * Safe to call any number of times and concurrently (webhook + callback page):
 * the PENDING/FAILED -> PAID transition is a conditional update, so the votes
 * are added exactly once per reference.
 */
export async function settleOrder(reference: string): Promise<SettleResult> {
  const order = await db.voteOrder.findUnique({ where: { reference } });
  if (!order) return { state: "not_found" };
  if (order.status === "PAID") {
    return { state: "paid", votes: order.votes, contestantId: order.contestantId };
  }

  // Never trust the browser or webhook payload: ask Paystack directly.
  const tx = await verifyTransaction(reference);

  if (tx.status !== "success") {
    if (tx.status === "failed" || tx.status === "reversed") {
      await db.voteOrder.updateMany({
        where: { id: order.id, status: "PENDING" },
        data: { status: "FAILED" },
      });
      return { state: "failed", reason: "Paystack declined the payment, so no votes were added. Go back to the contestant and try again." };
    }
    return { state: "pending" };
  }

  if (tx.amount !== order.amountKobo || tx.currency !== "NGN") {
    console.error(
      `[votes] amount mismatch for ${reference}: paid ${tx.amount} ${tx.currency}, expected ${order.amountKobo} NGN`,
    );
    await db.voteOrder.updateMany({
      where: { id: order.id, status: "PENDING" },
      data: { status: "FAILED" },
    });
    return { state: "failed", reason: "The amount paid doesn't match the number of votes, so no votes were added. Contact the organisers with your Paystack receipt." };
  }

  await db.$transaction(async (trx) => {
    const { count } = await trx.voteOrder.updateMany({
      where: { id: order.id, status: { not: "PAID" } },
      data: {
        status: "PAID",
        channel: tx.channel,
        paidAt: tx.paid_at ? new Date(tx.paid_at) : new Date(),
      },
    });
    if (count === 1) {
      await trx.contestant.update({
        where: { id: order.contestantId },
        data: { votes: { increment: order.votes } },
      });
    }
  });

  return { state: "paid", votes: order.votes, contestantId: order.contestantId };
}
