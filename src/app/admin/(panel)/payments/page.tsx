import Link from "next/link";
import { recheckOrder } from "@/app/admin/actions";
import { formatNaira } from "@/lib/config";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";

export const metadata = { title: "Payments" };

const STATUSES = ["ALL", "PAID", "PENDING", "FAILED"] as const;

function fmt(d: Date | null) {
  return d ? d.toLocaleString("en-NG", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" }) : "—";
}

export default async function Payments({ searchParams }: PageProps<"/admin/payments">) {
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === sp.status) ?? "PAID";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  const where: Prisma.VoteOrderWhereInput = {
    ...(status !== "ALL" ? { status } : {}),
    ...(q
      ? { OR: [{ email: { contains: q, mode: "insensitive" } }, { reference: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }] }
      : {}),
  };
  const orders = await db.voteOrder.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { contestant: { select: { name: true, number: true, category: true } } },
  });

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-semibold">Payments</h1>
        <a href="/api/admin/export" className="btn btn-secondary">Export paid payments (CSV)</a>
      </div>

      <form className="mb-6 flex flex-wrap gap-3">
        <div className="inline-flex rounded-full border border-line bg-surface-2 p-1 text-sm">
          {STATUSES.map((s) => (
            <Link key={s} href={`/admin/payments?status=${s}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              className={`rounded-full px-4 py-1.5 ${status === s ? "bg-brand font-semibold text-white" : "text-muted"}`}>
              {s[0] + s.slice(1).toLowerCase()}
            </Link>
          ))}
        </div>
        <input type="hidden" name="status" value={status} />
        <input name="q" defaultValue={q} placeholder="Search email, phone or reference" className="input max-w-xs py-2" />
      </form>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="text-left text-xs font-medium text-muted">
            <tr><th className="py-2">Date</th><th>Contestant</th><th className="text-right">Votes</th><th className="text-right">Amount</th><th>Voter</th><th>Status</th><th>Reference</th></tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-t border-line align-top">
                <td className="py-2.5 whitespace-nowrap text-muted">{fmt(o.paidAt ?? o.createdAt)}</td>
                <td>{o.contestant.category === "MR" ? "Mr" : "Miss"} #{o.contestant.number} {o.contestant.name}</td>
                <td className="text-right tabular-nums">{o.votes.toLocaleString()}</td>
                <td className="text-right tabular-nums">{formatNaira(o.amountKobo / 100)}</td>
                <td className="max-w-[200px]">
                  <div className="truncate">{o.email}</div>
                  {(o.name || o.phone) && <div className="truncate text-xs text-muted">{[o.name, o.phone].filter(Boolean).join(", ")}</div>}
                </td>
                <td>
                  <span className={o.status === "PAID" ? "text-brand" : o.status === "FAILED" ? "text-accent" : "text-muted"}>{o.status}</span>
                  {o.status !== "PAID" && (
                    <form action={recheckOrder.bind(null, o.reference)}>
                      <button className="text-xs text-muted underline hover:text-ink">Re-check</button>
                    </form>
                  )}
                </td>
                <td className="font-mono text-xs text-muted">{o.reference}</td>
              </tr>
            ))}
            {orders.length === 0 && <tr><td colSpan={7} className="py-6 text-center text-muted">No payments.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
