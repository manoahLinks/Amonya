// Checks the subaccount split sent to a fake Paystack. No database needed.
// Run: npm run test:split
import assert from "node:assert/strict";

process.env.PAYSTACK_SECRET_KEY = "sk_test_fake_for_tests";

let sent: Record<string, unknown> = {};
globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
  sent = JSON.parse(String(init?.body));
  return new Response(JSON.stringify({ status: true, message: "ok", data: {} }), { status: 200 });
}) as typeof fetch;

async function main() {
  const { initializeTransaction } = await import("../src/lib/paystack");
  const init = (amountKobo: number, subaccountCode: string | null) =>
    initializeTransaction({ email: "t@example.com", amountKobo, reference: "X", callbackUrl: "http://localhost", metadata: {}, subaccountCode });

  await init(1_000_000, "ACCT_test"); // ₦10,000
  assert.equal(sent.amount, 1_000_000);
  assert.equal(sent.subaccount, "ACCT_test");
  assert.equal(sent.transaction_charge, 30_000); // ₦300 = 3%
  assert.equal(sent.bearer, "subaccount");
  console.log("✓ main account keeps 3%, subaccount gets the rest");

  await init(1_000_000, null);
  assert.ok(!("subaccount" in sent) && !("transaction_charge" in sent) && !("bearer" in sent));
  console.log("✓ no split when no subaccount is set");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
