import "server-only";
import crypto from "node:crypto";
import { MAIN_ACCOUNT_PERCENT } from "./config";

const BASE = "https://api.paystack.co";

function secretKey() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key || key === "sk_test_xxx") throw new Error("PAYSTACK_SECRET_KEY is not configured");
  return key;
}

/** Paystack refused the request. The message is Paystack's own. */
export class PaystackError extends Error {}

async function paystack<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(BASE + path, {
    ...init,
    headers: {
      Authorization: `Bearer ${secretKey()}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });
  const body = (await res.json().catch(() => null)) as
    | { status: boolean; message: string; data: T }
    | null;
  if (!res.ok || !body?.status) {
    // Leave the query out: it can hold a bank account number.
    console.error(`[paystack] ${path.split("?")[0]} failed with ${res.status}`);
    throw new PaystackError(body?.message ?? res.statusText);
  }
  return body.data;
}

/**
 * Sends the subaccount its share of a payment. With no subaccount,
 * everything goes to the main account.
 *
 * transaction_charge is the main account's cut in kobo and overrides the percentage
 * set on the subaccount. The subaccount bears Paystack's fee because on some amounts
 * (e.g. ₦2,500) the fee is bigger than the main account's 3%.
 */
function splitParams(amountKobo: number, subaccount: string | null) {
  if (!subaccount) return {};
  return {
    subaccount,
    transaction_charge: Math.round((amountKobo * MAIN_ACCOUNT_PERCENT) / 100),
    bearer: "subaccount",
  };
}

export function initializeTransaction(input: {
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl: string;
  metadata: Record<string, unknown>;
  subaccountCode: string | null;
}) {
  return paystack<{ authorization_url: string; access_code: string; reference: string }>(
    "/transaction/initialize",
    {
      method: "POST",
      body: JSON.stringify({
        email: input.email,
        amount: input.amountKobo,
        currency: "NGN",
        reference: input.reference,
        callback_url: input.callbackUrl,
        metadata: input.metadata,
        ...splitParams(input.amountKobo, input.subaccountCode),
      }),
    },
  );
}

export type PaystackTransaction = {
  status: "success" | "failed" | "abandoned" | "ongoing" | "pending" | "processing" | "queued" | "reversed";
  reference: string;
  amount: number;
  currency: string;
  channel: string;
  paid_at: string | null;
};

export function verifyTransaction(reference: string) {
  return paystack<PaystackTransaction>(`/transaction/verify/${encodeURIComponent(reference)}`);
}

export type Bank = { name: string; code: string };

export async function listBanks(): Promise<Bank[]> {
  const banks = await paystack<(Bank & { active?: boolean })[]>("/bank?country=nigeria&currency=NGN");
  // Paystack sometimes lists the same code twice.
  const byCode = new Map(banks.filter((b) => b.active !== false).map((b) => [b.code, { name: b.name, code: b.code }]));
  return [...byCode.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Looks up the account holder's name. Throws if the account doesn't exist at that bank. */
export function resolveAccount(accountNumber: string, bankCode: string) {
  const query = new URLSearchParams({ account_number: accountNumber, bank_code: bankCode });
  return paystack<{ account_name: string; account_number: string }>(`/bank/resolve?${query}`);
}

export function createSubaccount(input: { name: string; bankCode: string; accountNumber: string }) {
  return paystack<{ subaccount_code: string }>("/subaccount", {
    method: "POST",
    body: JSON.stringify({
      business_name: input.name,
      settlement_bank: input.bankCode,
      account_number: input.accountNumber,
      // The main account's share, not the subaccount's.
      percentage_charge: MAIN_ACCOUNT_PERCENT,
    }),
  });
}

/** Checks the x-paystack-signature header: HMAC-SHA512 of the raw body with the secret key. */
export function isValidWebhookSignature(rawBody: string, signature: string | null) {
  if (!signature) return false;
  const expected = crypto.createHmac("sha512", secretKey()).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
