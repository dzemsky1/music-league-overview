"use client";

import { useState } from "react";

export type ShareData = { title: string; text: string; url: string };

/**
 * Phones and tablets get the native share sheet; everywhere else the link is copied,
 * since desktop share sheets are hit and miss.
 */
export async function shareLink(data: ShareData): Promise<"shared" | "copied" | "cancelled"> {
  const touch = window.matchMedia("(pointer: coarse)").matches;
  if (touch && navigator.share && (navigator.canShare?.(data) ?? true)) {
    try {
      await navigator.share(data);
      return "shared";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
      // Fall through to copying.
    }
  }
  try {
    await navigator.clipboard.writeText(data.url);
    return "copied";
  } catch {
    if (legacyCopy(data.url)) return "copied";
    // Last resort: show the link so they can copy it themselves.
    window.prompt("Copy this link:", data.url);
    return "cancelled";
  }
}

/** For browsers that block the clipboard API (some in-app browsers): copy through a hidden text box. */
function legacyCopy(text: string) {
  const box = document.createElement("textarea");
  box.value = text;
  box.setAttribute("readonly", "");
  box.style.position = "fixed";
  box.style.opacity = "0";
  document.body.appendChild(box);
  box.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    box.remove();
  }
}

/** Share, plus a short-lived label for the button: "Link copied" after a copy. */
export function useShare() {
  const [status, setStatus] = useState<"idle" | "copied">("idle");
  async function share(data: ShareData) {
    const result = await shareLink(data);
    if (result === "copied") {
      setStatus(result);
      setTimeout(() => setStatus("idle"), 2200);
    }
  }
  const label = status === "copied" ? "Link copied" : "Share";
  return { share, label, copied: status === "copied" };
}

export const SHARE_ICON = (
  <svg
    viewBox="0 0 24 24"
    width="16"
    height="16"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <path d="M12 3v12M7 8l5-5 5 5" />
    <path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
  </svg>
);
