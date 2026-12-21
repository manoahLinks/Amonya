export const EVENT_NAME = "Mr & Miss Amo 2026";

/** Price of one vote in naira. */
export const VOTE_PRICE_NAIRA = 100;

/** Upper limit on votes in a single payment (₦1,000,000 at ₦100/vote). */
export const MAX_VOTES_PER_ORDER = 10_000;

/** Percent of each payment kept by the main Paystack account. The rest goes to the payout account set in the admin. */
export const MAIN_ACCOUNT_PERCENT = 3;

export const CATEGORY_LABEL = { MR: "Mr Amo", MISS: "Miss Amo" } as const;

export function formatNaira(naira: number) {
  return "₦" + naira.toLocaleString("en-NG");
}

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
