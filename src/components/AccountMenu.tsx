"use client";

import type { User } from "@supabase/supabase-js";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

/** The signed-in avatar: opens a menu with their email, feedback and log out. */
export default function AccountMenu({ user }: { user: User }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const email = user.email ?? "";

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="account" ref={box}>
      <button
        type="button"
        className="avatar"
        aria-label="Account"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {(email[0] ?? "?").toUpperCase()}
      </button>
      {open && (
        <div className="account-menu" role="menu">
          <p className="account-email" title={email}>
            {email}
          </p>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              setFeedback(true);
            }}
          >
            Send feedback
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={async () => {
              setOpen(false);
              await supabase().auth.signOut();
              router.push("/");
            }}
          >
            Log out
          </button>
        </div>
      )}
      {feedback && <FeedbackDialog email={email} onClose={() => setFeedback(false)} />}
    </div>
  );
}

function FeedbackDialog({ email, onClose }: { email: string; onClose: () => void }) {
  const pathname = usePathname();
  const [message, setMessage] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    setState("sending");
    setError(null);
    const { error } = await supabase().from("feedback").insert({ email, message: message.trim(), page: pathname });
    if (error) {
      setState("idle");
      setError("Couldn't send that. Please try again.");
      return;
    }
    setState("sent");
  }

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="feedback-title">
        {state === "sent" ? (
          <>
            <h2 id="feedback-title" className="modal-title">
              Thanks!
            </h2>
            <p className="lede">Every note gets read.</p>
            <div className="actions">
              <button type="button" className="button" onClick={onClose}>
                Done
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={send}>
            <h2 id="feedback-title" className="modal-title">
              Send feedback
            </h2>
            <p className="lede">Ideas, bugs, a stat you wish existed. Anything helps.</p>
            <textarea
              className="modal-text"
              autoFocus
              required
              maxLength={5000}
              rows={5}
              placeholder="What's on your mind?"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            {error && <p className="error">{error}</p>}
            <div className="actions">
              <button type="submit" className="button" disabled={state === "sending" || !message.trim()}>
                {state === "sending" ? "Sending…" : "Send"}
              </button>
              <button type="button" className="inline-link" onClick={onClose}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
