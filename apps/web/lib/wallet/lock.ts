"use client";

import { getQorexEip1193Provider } from "@qorechain/qorex-rainbowkit";

/**
 * QoreX "locked" state, kept apart from wagmi's connected/disconnected.
 *
 * QoreX (0.4.x) holds the unlocked key only in its background service worker's memory. Chrome
 * suspends idle extension workers after ~30 s, and QoreX also auto-locks on a timer. Either way
 * `eth_accounts` starts returning `[]`, QoreX emits `accountsChanged([])`, and wagmi's injected
 * connector would treat that as a disconnect: the site forgets the wallet on the next page.
 *
 * Instead, the QoreX connector (see wagmi.ts) reports an empty account list here as "locked" and
 * keeps the session. `unlockQorex()` asks QoreX for accounts, which opens its unlock prompt.
 */

let locked = false;
const listeners = new Set<() => void>();

export function setWalletLocked(next: boolean): void {
  if (locked === next) return;
  locked = next;
  for (const l of listeners) l();
}

export function subscribeLocked(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isWalletLocked(): boolean {
  return locked;
}

export function isWalletLockedOnServer(): boolean {
  return false;
}

/**
 * Ask QoreX to unlock (and re-approve this site if needed), then restore the wagmi session.
 * Resolves once QoreX returns an account; rejects if the user cancels.
 */
export async function unlockQorex(): Promise<void> {
  const provider = getQorexEip1193Provider();
  if (!provider) throw new Error("QoreX is not installed or not available on this page.");
  const accounts = (await provider.request({ method: "eth_requestAccounts" })) as string[];
  if (!Array.isArray(accounts) || accounts.length === 0) {
    throw new Error("QoreX returned no account.");
  }
  setWalletLocked(false);

  // QoreX also emits accountsChanged on unlock, which wagmi picks up. Reconnect explicitly too,
  // in case the session was already dropped (e.g. the page was loaded while QoreX was locked).
  const [{ reconnect }, { wagmiConfig }] = await Promise.all([
    import("wagmi/actions"),
    import("./wagmi"),
  ]);
  if (wagmiConfig.state.status !== "connected") {
    await reconnect(wagmiConfig).catch(() => undefined);
  }
}
