"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useHasPending } from "@/lib/pending";
import { useUser } from "@/lib/store";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  // ?next= is read from the URL, which needs a Suspense boundary.
  return (
    <Suspense fallback={null}>
      <Login />
    </Suspense>
  );
}

function Login() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  // Only follow same-site paths.
  const destination = next?.startsWith("/") && !next.startsWith("//") ? next : "/";
  const user = useUser();
  const params = useSearchParams();
  const [mode, setMode] = useState<"login" | "signup">(params.get("signup") ? "signup" : "login");
  const waiting = useHasPending();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) router.replace(destination);
  }, [user, destination, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    const auth = supabase().auth;
    const { data, error } =
      mode === "login"
        ? await auth.signInWithPassword({ email, password })
        : await auth.signUp({ email, password });
    setBusy(false);
    if (error) return setError(error.message);
    // With email confirmation on, sign-up returns no session until the link is clicked.
    if (mode === "signup" && !data.session)
      setMessage(
        waiting
          ? "Check your email to confirm your account, then log in here. Your league will be waiting."
          : "Check your email to confirm your account, then log in.",
      );
  }

  return (
    <main className="narrow">
      <h1>{mode === "login" ? "Log in." : "Create an account."}</h1>
      <p className="lede">
        {waiting
          ? "Your league is uploaded and waiting. Create a free account to see its analytics."
          : mode === "login"
          ? "To add seasons and tag players. Viewing a shared league doesn't need an account."
          : "Your seasons belong to your account. Anyone you share a link with can view without one."}
      </p>

      <form className="form" onSubmit={submit}>
        <label className="field">
          <span>Email</span>
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            required
            minLength={6}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {mode === "signup" && <small>At least 6 characters.</small>}
        </label>

        {error && <p className="error">{error}</p>}
        {message && <p className="notice">{message}</p>}

        <div className="actions">
          <button className="button" type="submit" disabled={busy}>
            {busy ? "One sec…" : mode === "login" ? "Log in" : "Create account"}
          </button>
          <button
            type="button"
            className="inline-link"
            onClick={() => {
              setMode(mode === "login" ? "signup" : "login");
              setError(null);
              setMessage(null);
            }}
          >
            {mode === "login" ? "New here? Create an account" : "Have an account? Log in"}
          </button>
        </div>
      </form>
    </main>
  );
}
