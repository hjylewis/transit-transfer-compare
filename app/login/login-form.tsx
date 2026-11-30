"use client";

import { useActionState } from "react";
import { type LoginState, login } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, {} as LoginState);
  return (
    <form action={action} className="space-y-3">
      <label className="block">
        <span className="block text-sm">Passcode</span>
        <input
          name="passcode"
          type="password"
          autoComplete="current-password"
          required
          className="field w-full"
        />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn w-full">
        {pending ? "Checking…" : "Unlock"}
      </button>
    </form>
  );
}
