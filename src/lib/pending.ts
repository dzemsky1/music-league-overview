import { useSyncExternalStore } from "react";
import type { LeagueData } from "./parse";

/**
 * A league uploaded before signing up. It waits in this browser until there's an account to save it to,
 * which can span a page load (or an email confirmation), so it lives in localStorage.
 */
export type PendingUpload = { leagueName: string; seasonName: string; data: LeagueData };

const KEY = "pending-upload";
let memory: PendingUpload | null = null;

export function setPending(p: PendingUpload) {
  memory = p;
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // Too big for storage: it still survives until the page reloads.
  }
}

export function getPending(): PendingUpload | null {
  if (memory) return memory;
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as PendingUpload) : null;
  } catch {
    return null;
  }
}

export function clearPending() {
  memory = null;
  try {
    localStorage.removeItem(KEY);
  } catch {}
}

const noop = () => () => {};
/** Whether a league is waiting; false while the page is first being drawn, so server and browser agree. */
export function useHasPending() {
  return useSyncExternalStore(noop, () => !!getPending(), () => false);
}

/** An export dropped on the landing page, read and waiting for the upload page to name it. Memory only. */
let dropped: LeagueData | null = null;
export const setDropped = (d: LeagueData) => void (dropped = d);
export const peekDropped = () => dropped;
export const clearDropped = () => void (dropped = null);
