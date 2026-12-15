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
  const [mode, setMode] = useState<"login" | "signup" | "forgot">(
    params.get("signup") ? "signup" : params.get("forgot") ? "forgot" : "login",
  );
  const waiting = useHasPending();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) router.replace(destination);
  }, [user, destination, router]);

  function switchTo(m: typeof mode) {
    setMode(m);
    setError(null);
    setMessage(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    const auth = supabase().auth;
    if (mode === "forgot") {
      const { error } = await auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      setBusy(false);
      if (error) return setError(error.message);
      return setMessage("If there's an account for that email, a link to reset your password is on its way.");
    }
    const { data, error } =
      mode === "login" ? await auth.signInWithPassword({ email, password }) : await auth.signUp({ email, password });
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
      <h1>{mode === "login" ? "Log in." : mode === "signup" ? "Create an account." : "Reset your password."}</h1>
      <p className="lede">
        {mode === "forgot"
          ? "Enter your email and we'll send you a link to choose a new password."
          : waiting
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
        {mode !== "forgot" && (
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
            {mode === "login" && (
              <button type="button" className="inline-link forgot-link" onClick={() => switchTo("forgot")}>
                Forgot password?
              </button>
            )}
          </label>
        )}

        {error && <p className="error">{error}</p>}
        {message && <p className="notice">{message}</p>}

        <div className="actions login-actions">
          <button className="button" type="submit" disabled={busy}>
            {busy ? "One sec…" : mode === "login" ? "Log in" : mode === "signup" ? "Create account" : "Send reset link"}
          </button>
          <button type="button" className="inline-link" onClick={() => switchTo(mode === "login" ? "signup" : "login")}>
            {mode === "login"
              ? "New here? Create an account"
              : mode === "signup"
                ? "Have an account? Log in"
                : "Back to log in"}
          </button>
        </div>
      </form>
    </main>
  );
}
