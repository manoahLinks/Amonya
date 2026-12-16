import Link from "next/link";
import { AutoRefresh } from "@/components/AutoRefresh";
import { CATEGORY_LABEL, VOTE_PRICE_NAIRA, formatNaira } from "@/lib/config";
import { db } from "@/lib/db";

export const metadata = { title: "Dashboard" };

function hoursAgo(h: number) {
  return new Date(Date.now() - h * 3600 * 1000);
}

export default async function Dashboard() {
  const [paid, pendingCount, contestants, todayPaid] = await Promise.all([
    db.voteOrder.aggregate({ where: { status: "PAID" }, _sum: { amountKobo: true, votes: true }, _count: true }),
    db.voteOrder.count({ where: { status: "PENDING" } }),
    db.contestant.findMany({ where: { active: true }, orderBy: [{ category: "asc" }, { votes: "desc" }, { number: "asc" }] }),
    db.voteOrder.aggregate({
      where: { status: "PAID", paidAt: { gte: hoursAgo(24) } },
      _sum: { amountKobo: true },
    }),
  ]);

  const stats = [
    ["Total raised", formatNaira((paid._sum.amountKobo ?? 0) / 100)],
    ["Total votes", (paid._sum.votes ?? 0).toLocaleString()],
    ["Paid transactions", paid._count.toLocaleString()],
    ["Last 24 hours", formatNaira((todayPaid._sum.amountKobo ?? 0) / 100)],
  ];

  return (
    <div className="space-y-10">
      <AutoRefresh seconds={30} />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="card min-w-0 rounded-2xl p-4 sm:p-5">
            <div className="text-xs font-medium text-muted">{label}</div>
            <div className="mt-2 truncate font-display text-xl font-semibold text-brand tabular-nums sm:text-2xl">{value}</div>
          </div>
        ))}
      </div>
      {pendingCount > 0 && (
        <p className="text-sm text-muted">
          {pendingCount} payment{pendingCount === 1 ? "" : "s"} started but not completed.{" "}
          <Link href="/admin/payments?status=PENDING" className="text-brand">View</Link>
        </p>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {(["MR", "MISS"] as const).map((cat) => {
          const list = contestants.filter((c) => c.category === cat);
          return (
            <section key={cat} className="min-w-0">
              <h2 className="mb-3 font-display text-xl">{CATEGORY_LABEL[cat]}</h2>
              <table className="w-full text-sm">
                <thead className="text-left text-xs font-medium text-muted">
                  <tr><th className="py-2">#</th><th>Contestant</th><th className="text-right">Votes</th><th className="text-right">Amount</th></tr>
                </thead>
                <tbody>
                  {list.map((c, i) => (
                    <tr key={c.id} className="border-t border-line">
                      <td className="py-2.5 text-muted">{i + 1}</td>
                      <td><Link href={`/admin/contestants/${c.id}`} className="inline-block py-1 hover:text-brand">{c.name} <span className="text-muted">No. {c.number}</span></Link></td>
                      <td className="text-right tabular-nums">{c.votes.toLocaleString()}</td>
                      <td className="text-right tabular-nums text-muted">{formatNaira(c.votes * VOTE_PRICE_NAIRA)}</td>
                    </tr>
                  ))}
                  {list.length === 0 && <tr><td colSpan={4} className="py-4 text-muted">No contestants.</td></tr>}
                </tbody>
              </table>
            </section>
          );
        })}
      </div>
    </div>
  );
}
