import Link from "next/link";
import { ContestantForm } from "@/components/admin/ContestantForm";

export const metadata = { title: "Add contestant" };

export default function NewContestant() {
  return (
    <div>
      <Link href="/admin/contestants" className="text-sm text-muted hover:text-ink">Back to contestants</Link>
      <h1 className="mb-6 mt-3 font-display text-2xl font-semibold">Add contestant</h1>
      <ContestantForm />
    </div>
  );
}
