# Mr & Miss Amo 2026 — Voting

Paid voting site for the pageant. ₦100 per vote, unlimited votes, payments via Paystack.
Votes are counted **only after Paystack confirms the payment**.

## Run locally

```bash
npm install
cp .env.example .env        # then fill in the values
npm run db:migrate          # create tables
npm run db:seed             # optional: sample contestants
npm run dev                 # http://localhost:3000
```

Admin: http://localhost:3000/admin (password = `ADMIN_PASSWORD`).

## How payment → votes works

1. Voter picks a contestant and a number of votes → `POST /api/votes` creates a PENDING order and a Paystack transaction (amount = votes × ₦100).
2. Voter pays on Paystack and is sent back to `/vote/complete?reference=…`.
3. Votes are added by `settleOrder()` (`src/lib/votes.ts`), triggered by **both** the callback page and the Paystack webhook (`/api/paystack/webhook`).
   It always re-verifies the transaction with Paystack's API, checks the amount and currency, and counts each reference exactly once.

Test it: `npm run test:settle` (uses a fake Paystack against your local DB).

## Paystack setup

- Put your secret key in `PAYSTACK_SECRET_KEY` (test key while building, live key at launch).
- Dashboard → Settings → API Keys & Webhooks → Webhook URL: `https://YOUR-DOMAIN/api/paystack/webhook`
- Fees are absorbed by the event (Paystack's default — voters pay exactly ₦100 × votes).
- Split: in Admin → Settings → Payout account, add a bank account to receive 97% of each new payment. This creates a Paystack subaccount. The main account keeps 3% (`MAIN_ACCOUNT_PERCENT` in `src/lib/config.ts`) and the subaccount pays Paystack's fee. Then verify the subaccount in the Paystack dashboard, or its first payout is held. If you switch between test and live keys, add the account again.
- Test cards: https://paystack.com/docs/payments/test-payments

## Deploy (Vercel + Neon/Supabase Postgres)

1. Create a Postgres database. Set `DATABASE_URL` to the pooled connection string and `DIRECT_URL` to the direct one (Neon shows both under Connect).
2. Set all variables from `.env.example` in Vercel (`NEXT_PUBLIC_SITE_URL` = your real domain).
3. Run `npm run db:deploy` with `DIRECT_URL` pointing at the production database. Add `?connect_timeout=30` to the URL: from Nigeria the TLS handshake to an EU server can exceed Prisma's 5-second default, which shows up as `P1001: Can't reach database server`.
4. Set the Paystack webhook URL, then make one real ₦100 vote to confirm.
