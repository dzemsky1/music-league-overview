"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useUser } from "@/lib/store";
import { supabase } from "@/lib/supabase";

/** Where the reset email's link lands: the link signs them in, then they choose a new password. */
export default function ResetPasswordPage() {
  const router = useRouter();
  const user = useUser();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user === undefined) return null;

  if (!user) {
    return (
      <main className="narrow">
        <h1>This link has expired.</h1>
        <p className="lede">Reset links work once and only for a short while. Request a new one and try again.</p>
        <div className="actions" style={{ marginTop: 28 }}>
          <Link href="/login?forgot=1" className="button">
            Send a new link
          </Link>
        </div>
      </main>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await supabase().auth.updateUser({ password });
    setBusy(false);
    if (error) return setError(error.message);
    router.replace("/");
  }

  return (
    <main className="narrow">
      <h1>Choose a new password.</h1>
      <p className="lede">For {user.email}.</p>
      <form className="form" onSubmit={submit}>
        <label className="field">
          <span>New password</span>
          <input
            type="password"
            required
            minLength={6}
            autoFocus
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <small>At least 6 characters.</small>
        </label>
        {error && <p className="error">{error}</p>}
        <div className="actions">
          <button className="button" type="submit" disabled={busy}>
            {busy ? "One sec…" : "Save password"}
          </button>
        </div>
      </form>
    </main>
  );
}
