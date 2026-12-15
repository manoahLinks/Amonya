import { AdminNav } from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/auth";
import { logout } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  return (
    <div className="mx-auto max-w-6xl px-5 py-6">
      <div className="mb-8 flex items-center justify-between gap-4 border-b border-line pb-3">
        <AdminNav />
        <form action={logout}>
          <button className="whitespace-nowrap text-sm text-muted hover:text-accent">Log out</button>
        </form>
      </div>
      {children}
    </div>
  );
}
