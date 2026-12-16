import Link from "next/link";
import { ContestantPhoto } from "@/components/ContestantPhoto";
import { CATEGORY_LABEL } from "@/lib/config";
import { db } from "@/lib/db";

export const metadata = { title: "Contestants" };

export default async function ContestantsAdmin() {
  const contestants = await db.contestant.findMany({ orderBy: [{ category: "asc" }, { number: "asc" }] });
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold">Contestants</h1>
        <Link href="/admin/contestants/new" className="btn btn-primary">Add contestant</Link>
      </div>
      {(["MR", "MISS"] as const).map((cat) => (
        <section key={cat} className="mb-10">
          <h2 className="mb-3 text-sm font-semibold text-ink">{CATEGORY_LABEL[cat]}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
            {contestants.filter((c) => c.category === cat).map((c) => (
              <Link key={c.id} href={`/admin/contestants/${c.id}`}
                className={`overflow-hidden card rounded-xl hover:border-brand ${c.active ? "" : "opacity-50"}`}>
                <ContestantPhoto id={c.id} name={c.name} hasPhoto={c.hasPhoto} version={c.updatedAt} className="aspect-[4/5] w-full" />
                <div className="p-3 text-sm">
                  <div className="text-xs text-brand">No. {c.number}{c.active ? "" : ", hidden"}</div>
                  <div className="truncate">{c.name}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
