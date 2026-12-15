// Tests the vote-settlement rules against the local DB with a fake Paystack.
// Run: npm run test:settle
import "dotenv/config";
import assert from "node:assert/strict";
import crypto from "node:crypto";

process.env.PAYSTACK_SECRET_KEY = "sk_test_fake_for_tests";

let paystackReply: Record<string, unknown> = {};
globalThis.fetch = (async () =>
  new Response(JSON.stringify({ status: true, message: "ok", data: paystackReply }), { status: 200 })) as typeof fetch;

async function main() {
  const { db } = await import("../src/lib/db");
  const { settleOrder, newReference } = await import("../src/lib/votes");
  const { isValidWebhookSignature } = await import("../src/lib/paystack");

  const c = await db.contestant.create({
    data: { name: "Test Contestant", category: "MR", number: 900 + Math.floor(Math.random() * 99) },
  });
  const mkOrder = (votes: number) =>
    db.voteOrder.create({ data: { reference: newReference(), contestantId: c.id, votes, amountKobo: votes * 10000, email: "t@example.com" } });
  const votesNow = async () => (await db.contestant.findUniqueOrThrow({ where: { id: c.id } })).votes;

  try {
    // 1. Successful payment, settled 5 times concurrently -> counted once.
    const o1 = await mkOrder(7);
    paystackReply = { status: "success", reference: o1.reference, amount: 70000, currency: "NGN", channel: "card", paid_at: new Date().toISOString() };
    await Promise.all(Array.from({ length: 5 }, () => settleOrder(o1.reference)));
    assert.equal(await votesNow(), 7, "votes counted exactly once");
    console.log("✓ concurrent settle counts votes once");

    // 2. Underpaid -> not counted, order FAILED.
    const o2 = await mkOrder(10);
    paystackReply = { status: "success", reference: o2.reference, amount: 10000, currency: "NGN", channel: "card", paid_at: null };
    const r2 = await settleOrder(o2.reference);
    assert.equal(r2.state, "failed");
    assert.equal(await votesNow(), 7);
    console.log("✓ amount mismatch is rejected");

    // 3. Abandoned payment -> stays pending, nothing counted.
    const o3 = await mkOrder(3);
    paystackReply = { status: "abandoned", reference: o3.reference, amount: 30000, currency: "NGN", channel: "card", paid_at: null };
    assert.equal((await settleOrder(o3.reference)).state, "pending");
    assert.equal(await votesNow(), 7);
    console.log("✓ abandoned payment stays pending");

    // 4. ...then the voter completes it -> counted.
    paystackReply = { ...paystackReply, status: "success" };
    assert.equal((await settleOrder(o3.reference)).state, "paid");
    assert.equal(await votesNow(), 10);
    console.log("✓ pending payment counted once it succeeds");

    // 5. Unknown reference.
    assert.equal((await settleOrder("NOPE")).state, "not_found");
    console.log("✓ unknown reference ignored");

    // 6. Webhook signature.
    const body = JSON.stringify({ event: "charge.success", data: { reference: "X" } });
    const sig = crypto.createHmac("sha512", process.env.PAYSTACK_SECRET_KEY!).update(body).digest("hex");
    assert.equal(isValidWebhookSignature(body, sig), true);
    assert.equal(isValidWebhookSignature(body, "bad"), false);
    assert.equal(isValidWebhookSignature(body + " ", sig), false);
    assert.equal(isValidWebhookSignature(body, null), false);
    console.log("✓ webhook signature check");
  } finally {
    await db.voteOrder.deleteMany({ where: { contestantId: c.id } });
    await db.contestant.delete({ where: { id: c.id } });
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
