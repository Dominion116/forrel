"use client";

import { getQorexEip1193Provider } from "@qorechain/qorex-rainbowkit";
import { reconnect } from "wagmi/actions";

import { setWalletLocked } from "./lock";
import { wagmiConfig } from "./wagmi";

/**
 * Restore the previous wallet session after a full page load.
 *
 * QoreX is found with a one-shot EIP-6963 request. On a fresh load the extension can announce
 * itself a moment after React mounts; wagmi's built-in reconnect then finds no provider, decides
 * the wallet is not authorized and drops the session. This fallback waits (briefly) for QoreX and
 * reconnects again. While it runs, `isRestoring()` is true so the UI can say "Reconnecting…"
 * instead of offering "Connect QoreX".
 */

const WAIT_MS = 3000;
const POLL_MS = 100;

let restoring = false;
let started = false;
const listeners = new Set<() => void>();

function setRestoring(next: boolean) {
  restoring = next;
  for (const l of listeners) l();
}

export function subscribeRestoring(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isRestoring(): boolean {
  return restoring;
}

export function isRestoringOnServer(): boolean {
  return false;
}

/** A wallet was connected last time and the user didn't press Disconnect. */
async function hadSession(): Promise<boolean> {
  try {
    const recent = await wagmiConfig.storage?.getItem("recentConnectorId");
    if (typeof recent !== "string" || recent.length === 0) return false;
    // wagmi's injected connector (shimDisconnect) sets this flag on an explicit disconnect.
    const disconnected = await wagmiConfig.storage?.getItem(`${recent}.disconnected` as never);
    return !disconnected;
  } catch {
    return false;
  }
}

function waitForQorex(timeoutMs: number): Promise<void> {
  return new Promise((resolve) => {
    if (getQorexEip1193Provider()) return resolve();
    const startedAt = Date.now();
    const done = () => {
      window.clearInterval(timer);
      window.removeEventListener("eip6963:announceProvider", onAnnounce);
      resolve();
    };
    const onAnnounce = () => {
      if (getQorexEip1193Provider()) done();
    };
    const timer = window.setInterval(() => {
      if (getQorexEip1193Provider() || Date.now() - startedAt > timeoutMs) done();
    }, POLL_MS);
    window.addEventListener("eip6963:announceProvider", onAnnounce);
  });
}

/** Wait until wagmi's own reconnect attempt has finished. */
function waitForIdle(timeoutMs: number): Promise<void> {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const check = () => {
      const { status } = wagmiConfig.state;
      if ((status !== "reconnecting" && status !== "connecting") || Date.now() - startedAt > timeoutMs) {
        resolve();
      } else {
        window.setTimeout(check, POLL_MS);
      }
    };
    check();
  });
}

/**
 * Fallback for wagmi's reconnect-on-mount, run once per page load (safe under React Strict Mode).
 * If wagmi already restored the session, this does nothing. If QoreX is present but locked,
 * the wallet is marked locked so the UI offers "Unlock QoreX".
 */
export async function restoreWalletSession(): Promise<void> {
  if (started || typeof window === "undefined") return;
  started = true;

  if (!(await hadSession())) return;

  setRestoring(true);
  try {
    await waitForQorex(WAIT_MS);
    if (!getQorexEip1193Provider()) return;
    await waitForIdle(WAIT_MS);
    if (wagmiConfig.state.status !== "connected") {
      await reconnect(wagmiConfig).catch(() => undefined);
    }
    // QoreX is there and this site was connected, but it returned no account: it is locked.
    // Offer "Unlock QoreX" rather than a fresh "Connect QoreX".
    if (wagmiConfig.state.status !== "connected") {
      setWalletLocked(true);
    }
  } finally {
    setRestoring(false);
  }
}
