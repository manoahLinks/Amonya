import Link from "next/link";
import { AutoRefresh } from "@/components/AutoRefresh";
import { db } from "@/lib/db";
import { settleOrder } from "@/lib/votes";

export const dynamic = "force-dynamic";
export const metadata = { title: "Payment status", robots: { index: false } };

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto flex max-w-md flex-col items-center px-5 py-16 text-center sm:py-24">{children}</div>;
}

export default async function VoteCompletePage({ searchParams }: PageProps<"/vote/complete">) {
  const sp = await searchParams;
  const reference = typeof sp.reference === "string" ? sp.reference : typeof sp.trxref === "string" ? sp.trxref : null;

  let result: Awaited<ReturnType<typeof settleOrder>> | { state: "error" } = { state: "not_found" };
  if (reference) {
    try {
      result = await settleOrder(reference);
    } catch (err) {
      console.error("[complete] settle failed", err);
      result = { state: "error" };
    }
  }

  if (result.state === "paid") {
    const contestant = await db.contestant.findUnique({
      where: { id: result.contestantId },
      select: { id: true, name: true },
    });
    const first = contestant?.name.split(" ")[0] ?? "your contestant";
    return (
      <Shell>
        <div className="animate-stamp flex h-20 w-20 items-center justify-center rounded-full bg-brand text-white">
          <svg aria-hidden viewBox="0 0 24 24" className="h-10 w-10"><path fill="currentColor" d="M9.5 16.2 5.3 12l-1.4 1.4 5.6 5.6L20.1 8.4 18.7 7z" /></svg>
        </div>
        <h1 className="mt-8 font-display text-2xl font-semibold sm:text-3xl">Your votes are in</h1>
        <p className="mt-4 text-muted">
          {result.votes.toLocaleString()} vote{result.votes === 1 ? "" : "s"} for{" "}
          <span className="font-semibold text-ink">{contestant?.name}</span> {result.votes === 1 ? "has" : "have"} been counted.
          Paystack has emailed you a receipt.
        </p>
        <div className="mt-8 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
          {contestant && (
            <Link href={`/contestants/${contestant.id}#vote`} className="btn btn-primary">
              Vote for {first} again
            </Link>
          )}
          <Link href="/#contestants" className="btn btn-secondary">
            See all contestants
          </Link>
        </div>
      </Shell>
    );
  }

  if (result.state === "pending" || result.state === "error") {
    return (
      <Shell>
        <AutoRefresh seconds={4} maxTimes={15} />
        <span aria-hidden className="h-12 w-12 animate-spin rounded-full border-4 border-brand-soft border-t-brand" />
        <h1 className="mt-8 font-display text-2xl font-semibold" role="status">Confirming your payment</h1>
        <p className="mt-4 text-muted">
          Paystack hasn&apos;t confirmed your payment yet. This page checks again on its own. Once the payment is
          confirmed, your votes are counted, even if you close this page.
        </p>
        {reference && <p className="mt-6 text-xs text-muted">Payment reference: <span className="font-medium text-ink">{reference}</span></p>}
      </Shell>
    );
  }

  return (
    <Shell>
      <h1 className="font-display text-2xl font-semibold">
        {result.state === "failed" ? "Payment didn't go through" : "We can't find this payment"}
      </h1>
      <p className="mt-4 text-muted">
        {result.state === "failed"
          ? result.reason
          : "This link doesn't match a payment. If money left your account, contact the organisers with your Paystack receipt."}
      </p>
      <Link href="/#contestants" className="btn btn-primary mt-8">Back to contestants</Link>
    </Shell>
  );
}
