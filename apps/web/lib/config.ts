import { DIANA_CHAIN_ID, DIANA_DEPLOYMENT, DIANA_EXPLORER_URL, type Hex } from "@forrel/core";

import { MOCK_REGISTRY } from "@/lib/chain/fixtures";

/** App-wide settings read from public env vars. */

export const CHAIN_MODE: "mock" | "live" = process.env.NEXT_PUBLIC_CHAIN_MODE === "live" ? "live" : "mock";

/** The deployed registry: NEXT_PUBLIC_REGISTRY_ADDRESS, else the known Diana deployment. */
export const DEPLOYED_REGISTRY: Hex =
  (process.env.NEXT_PUBLIC_REGISTRY_ADDRESS?.trim() as Hex | undefined) || DIANA_DEPLOYMENT.registry;

/** Block the registry was deployed at; enables tx links from event logs. */
export const REGISTRY_DEPLOY_BLOCK: bigint = (() => {
  const raw = process.env.NEXT_PUBLIC_REGISTRY_DEPLOY_BLOCK?.trim();
  return raw && /^\d+$/.test(raw) ? BigInt(raw) : DIANA_DEPLOYMENT.deployedAtBlock;
})();

/** Where people report problems or get in touch. */
export const ISSUES_URL = "https://github.com/Dominion116/forrel/issues";

/**
 * The registry address bound into every signed message.
 * Mock mode always uses the mock address so demo signatures stay valid.
 */
export const REGISTRY_ADDRESS: Hex = CHAIN_MODE === "mock" ? MOCK_REGISTRY : (DEPLOYED_REGISTRY ?? MOCK_REGISTRY);

export const CHAIN_ID = DIANA_CHAIN_ID;

export const GITHUB_URL = "https://github.com/Dominion116/forrel";
export const VECTORS_URL = `${GITHUB_URL}/tree/main/packages/core/vectors`;

/**
 * Explorer links. Transactions go through our `/tx/<evm hash>` route, which finds the Cosmos hash
 * the explorer needs and redirects. The explorer opens on mainnet: Diana needs "Testnet" selected.
 */
export const txUrl = (hash: string) => `/tx/${hash}`;
export const addressUrl = (addr: string) => `${DIANA_EXPLORER_URL}/address/${addr}`;
export const EXPLORER_NETWORK_HINT = "On the explorer, switch the network to Testnet.";

/** Rough gas per action (PRD §12.4), shown before submitting. */
export const GAS_ESTIMATES = {
  registerProject: 1_400_000n,
  publish: 1_300_000n,
  rotateKey: 800_000n,
  revoke: 150_000n,
} as const;
