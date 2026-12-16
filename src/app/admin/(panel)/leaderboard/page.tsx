import Link from "next/link";
import { AutoRefresh } from "@/components/AutoRefresh";
import { ContestantPhoto } from "@/components/ContestantPhoto";
import { CATEGORY_LABEL } from "@/lib/config";
import { db } from "@/lib/db";
import type { Category } from "@/generated/prisma/enums";

export const metadata = { title: "Leaderboard" };

function ranked(category: Category) {
  return db.contestant.findMany({
    where: { active: true, category },
    select: { id: true, name: true, number: true, votes: true, hasPhoto: true, updatedAt: true },
    orderBy: [{ votes: "desc" }, { number: "asc" }],
  });
}

export default async function LeaderboardPage() {
  const [mr, miss] = await Promise.all([ranked("MR"), ranked("MISS")]);

  return (
    <div>
      <AutoRefresh seconds={15} />
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-display text-2xl font-semibold">Leaderboard</h1>
        <p className="text-sm text-muted">Visible to admins only. Refreshes every 15 seconds.</p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-2">
        {([["MR", mr], ["MISS", miss]] as const).map(([cat, list]) => {
          const top = Math.max(1, ...list.map((c) => c.votes));
          return (
            <section key={cat} className="min-w-0">
              <h2 className="mb-4 font-display text-2xl text-brand">{CATEGORY_LABEL[cat]}</h2>
              {list.length === 0 && <p className="text-muted">No contestants yet.</p>}
              <ol className="space-y-3">
                {list.map((c, i) => (
                  <li key={c.id}>
                    <Link
                      href={`/admin/contestants/${c.id}`}
                      className={`flex items-center gap-3 card rounded-2xl p-3 sm:gap-4 transition hover:border-brand/60 ${
                        i === 0 && c.votes > 0 ? "border-brand/50" : "border-line"
                      }`}
                    >
                      <span className={`w-6 shrink-0 text-center sm:w-7 font-display text-xl ${i === 0 ? "text-accent" : i < 3 ? "text-brand" : "text-muted"}`}>{i + 1}</span>
                      <ContestantPhoto id={c.id} name={c.name} hasPhoto={c.hasPhoto} version={c.updatedAt}
                        className="h-12 w-12 shrink-0 rounded-xl text-base sm:h-14 sm:w-14 sm:text-lg" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="min-w-0 break-words leading-snug">
                            {c.name} <span className="whitespace-nowrap text-xs text-muted">No. {c.number}</span>
                          </span>
                          <span className="shrink-0 font-display tabular-nums">{c.votes.toLocaleString()}</span>
                        </div>
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
                          <div className="h-full rounded-full bg-gradient-to-r from-[#0a7a3d] to-[#2fa565]"
                            style={{ width: `${(c.votes / top) * 100}%` }} />
                        </div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          );
        })}
      </div>
    </div>
  );
}
