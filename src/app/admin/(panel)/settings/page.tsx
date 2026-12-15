import { SettingsForm } from "@/components/admin/SettingsForm";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Settings" };

/** Date -> "YYYY-MM-DDTHH:mm" in Lagos time (UTC+1) for a datetime-local input. */
function toLagosInput(d: Date | null) {
  return d ? new Date(d.getTime() + 3600_000).toISOString().slice(0, 16) : "";
}

export default async function SettingsPage() {
  const s = await getSettings();
  return (
    <div className="max-w-lg">
      <h1 className="mb-6 font-display text-2xl font-semibold">Settings</h1>
      <SettingsForm votingOpen={s.votingOpen} closesAt={toLagosInput(s.closesAt)} />
    </div>
  );
}
