"use client";

import { useActionState } from "react";
import { login } from "@/app/admin/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-4 card rounded-2xl p-6">
      <input name="password" type="password" required autoFocus placeholder="Password" className="input" />
      {state?.error && <p className="text-sm text-accent">{state.error}</p>}
      <button disabled={pending} className="btn btn-primary w-full">
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
