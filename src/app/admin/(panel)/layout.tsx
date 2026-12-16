import { AdminNav } from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/auth";
import { logout } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  const logoutButton = (
    <form action={logout}>
      <button className="inline-flex min-h-11 items-center whitespace-nowrap px-2 text-sm text-muted hover:text-accent">Log out</button>
    </form>
  );
  return (
    <div className="mx-auto max-w-6xl px-5 py-4 sm:py-6">
      {/* Phones: "Admin" + Log out on one row, the tabs on a full-width row below. Larger screens: one row. */}
      <div className="mb-6 border-b border-line pb-2 sm:mb-8 sm:flex sm:items-center sm:justify-between sm:gap-4 sm:pb-3">
        <div className="flex items-center justify-between sm:hidden">
          <span className="text-sm font-semibold text-ink">Admin</span>
          {logoutButton}
        </div>
        <AdminNav />
        <div className="hidden sm:block">{logoutButton}</div>
      </div>
      {children}
    </div>
  );
}
