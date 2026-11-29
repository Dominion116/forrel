import { connectorsForWallets, type Wallet } from "@rainbow-me/rainbowkit";
import { injectedWallet } from "@rainbow-me/rainbowkit/wallets";
import {
  qorechain as rawQorechain,
  qorechainTestnet as rawQorechainTestnet,
} from "@qorechain/evm";
import { qorexWallet } from "@qorechain/qorex-rainbowkit";
import type { Chain } from "viem";
import { createConfig, http } from "wagmi";

import { setWalletLocked } from "./lock";

// `@qorechain/evm` targets viem ~2.53 where `PrepareTransactionRequestPhase` did not yet include
// `"afterFillTransactionError"`; widen to the workspace `viem` `Chain` type.
export const qorechainTestnet = rawQorechainTestnet as unknown as Chain;
export const qorechain = rawQorechain as unknown as Chain;

/**
 * QoreX, but an empty account list means "locked", not "disconnected".
 *
 * QoreX returns `eth_accounts: []` whenever its key is not in memory: after its auto-lock timer, or
 * after Chrome suspends the extension's idle service worker. wagmi's injected connector would
 * disconnect on that, so the wallet vanished as you moved between pages. Here the session is
 * kept and the UI offers "Unlock QoreX" (see lock.ts). Real account switches pass through.
 */
const qorexWalletKeepingSession = (): Wallet => {
  const wallet = qorexWallet({ pollAccountsOnFocus: true });
  return {
    ...wallet,
    createConnector: (details) => {
      const createFn = wallet.createConnector(details);
      return ((config) => {
        const connector = createFn(config);
        const original = connector.onAccountsChanged;
        return {
          ...connector,
          async onAccountsChanged(this: typeof connector, accounts: string[]) {
            if (accounts.length === 0) {
              setWalletLocked(true);
              return;
            }
            setWalletLocked(false);
            return original.call(this, accounts as never);
          },
          async disconnect(this: typeof connector) {
            setWalletLocked(false);
            return connector.disconnect.call(this);
          },
        };
      }) as typeof createFn;
    },
  };
};

// QoreX first, then any other injected (EIP-1193) wallet, adapted from
// `create-qorechain-dapp`'s `viem-wagmi` template for Next.js App Router.
const connectors = connectorsForWallets(
  [
    {
      groupName: "Recommended",
      wallets: [qorexWalletKeepingSession, injectedWallet],
    },
  ],
  {
    appName: "Forrel",
    projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ?? "unused",
  },
);

// Diana testnet is listed first so fresh connections default to it.
export const wagmiConfig = createConfig({
  chains: [qorechainTestnet, qorechain],
  connectors,
  ssr: true,
  transports: {
    [qorechainTestnet.id]: http(),
    [qorechain.id]: http(),
  },
});
