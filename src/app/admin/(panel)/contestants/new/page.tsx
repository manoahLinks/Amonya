import Link from "next/link";
import { ContestantForm } from "@/components/admin/ContestantForm";

export const metadata = { title: "Add contestant" };

export default function NewContestant() {
  return (
    <div>
      <Link href="/admin/contestants" className="-ml-1 inline-flex min-h-11 items-center gap-1 pl-1 pr-3 text-sm text-muted hover:text-ink">
        <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4"><path fill="currentColor" d="M12.7 4.3 7 10l5.7 5.7-1.06 1.06L4.88 10l6.76-6.76z" /></svg>
        Contestants
      </Link>
      <h1 className="mb-6 mt-1 font-display text-2xl font-semibold">Add contestant</h1>
      <ContestantForm />
    </div>
  );
}
