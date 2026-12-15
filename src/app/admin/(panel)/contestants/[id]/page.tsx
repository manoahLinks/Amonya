import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteContestant } from "@/app/admin/actions";
import { ContestantForm } from "@/components/admin/ContestantForm";
import { db } from "@/lib/db";

export const metadata = { title: "Edit contestant" };

export default async function EditContestant({ params, searchParams }: PageProps<"/admin/contestants/[id]">) {
  const { id } = await params;
  const { created } = await searchParams;
  const c = await db.contestant.findUnique({ where: { id } });
  if (!c) notFound();
  const orders = await db.voteOrder.count({ where: { contestantId: id } });

  return (
    <div>
      <Link href="/admin/contestants" className="text-sm text-muted hover:text-ink">Back to contestants</Link>
      <div className="mb-6 mt-3 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-display text-2xl font-semibold">{c.name}</h1>
        <span className="text-sm text-muted">{c.votes.toLocaleString()} votes</span>
      </div>
      <ContestantForm
        key={c.updatedAt.getTime()}
        notice={created ? "Contestant added." : undefined}
        initial={{
          id: c.id,
          name: c.name,
          category: c.category,
          number: c.number,
          bio: c.bio,
          active: c.active,
          photoUrl: c.hasPhoto ? `/api/photos/${c.id}?v=${c.updatedAt.getTime()}` : null,
        }}
      />
      <form action={deleteContestant.bind(null, c.id)} className="mt-12 border-t border-line pt-6">
        <button className="text-sm text-accent hover:underline">
          {orders > 0 ? "Hide contestant (has payments, so it can't be deleted)" : "Delete contestant"}
        </button>
      </form>
    </div>
  );
}
