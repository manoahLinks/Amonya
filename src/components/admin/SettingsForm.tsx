"use client";

import { useActionState } from "react";
import { saveSettings } from "@/app/admin/actions";

export function SettingsForm(props: { votingOpen: boolean; closesAt: string }) {
  const [state, action, pending] = useActionState(saveSettings, undefined);
  return (
    <form action={action} className="space-y-6 card rounded-2xl p-6">
      <label className="flex items-start gap-3">
        <input type="checkbox" name="votingOpen" defaultChecked={props.votingOpen} className="mt-1 accent-[#0a7a3d]" />
        <span>
          <span className="block">Voting open</span>
          <span className="text-sm text-muted">Turn off to pause voting immediately.</span>
        </span>
      </label>
      <div>
        <label className="mb-1.5 block">Voting closes at (Lagos time)</label>
        <input type="datetime-local" name="closesAt" defaultValue={props.closesAt} className="input" />
        <p className="mt-1.5 text-sm text-muted">Leave empty for no deadline. Shows a countdown on the home page.</p>
      </div>
      {state?.error && <p className="text-sm text-accent">{state.error}</p>}
      {state?.ok && <p className="text-sm text-brand">{state.ok}</p>}
      <button disabled={pending} className="btn btn-primary">{pending ? "Saving…" : "Save settings"}</button>
    </form>
  );
}
