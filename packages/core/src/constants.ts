import type { Hex, RevokeReasonCode } from "./types";

/** QoreChain Diana testnet EVM chain ID. */
export const DIANA_CHAIN_ID = 9800;

/** Public QoreChain Diana testnet EVM JSON-RPC endpoint. */
export const DIANA_RPC_URL = "https://evm-testnet.qore.host";

/** Public QoreChain Diana testnet REST (Cosmos LCD) endpoint. Sends no CORS headers. */
export const DIANA_REST_URL = "https://api-testnet.qore.host";

/**
 * QoreChain's block explorer. One site for mainnet and testnet: it opens on mainnet and keeps the
 * visitor's choice in a cookie (no URL parameter), so Diana links need "switch to Testnet".
 * Address pages take a 0x or qor1 address. Transaction pages take the **Cosmos** tx hash, not the
 * EVM hash: resolve it with {@link cosmosTxHashOf}.
 */
export const DIANA_EXPLORER_URL = "https://explore.qore.network";

/**
 * The Cosmos transaction hash (uppercase hex, as the explorer uses) of an EVM transaction, looked
 * up through the REST API's `ethereum_tx.ethereumTxHash` event index. Null when not found.
 * Browsers can't call the REST API directly (no CORS): use a server route or a proxy as `rest`.
 */
export async function cosmosTxHashOf(evmTxHash: string, rest: string = DIANA_REST_URL): Promise<string | null> {
  if (!/^0x[0-9a-fA-F]{64}$/.test(evmTxHash)) return null;
  const query = encodeURIComponent(`ethereum_tx.ethereumTxHash='${evmTxHash.toLowerCase()}'`);
  const res = await fetch(`${rest}/cosmos/tx/v1beta1/txs?query=${query}&limit=1`);
  if (!res.ok) return null;
  const body = (await res.json()) as { tx_responses?: { txhash?: string }[] };
  const hash = body.tx_responses?.[0]?.txhash;
  return hash && /^[0-9A-Fa-f]{64}$/.test(hash) ? hash.toUpperCase() : null;
}

/** Explorer link for a transaction, given its Cosmos hash. */
export const explorerCosmosTxUrl = (cosmosTxHash: string) => `${DIANA_EXPLORER_URL}/tx/${cosmosTxHash.toUpperCase()}`;

/** Explorer link for a 0x or qor1 address. */
export const explorerAddressUrl = (address: string) => `${DIANA_EXPLORER_URL}/address/${address}`;

/** Precompile address for `pqcVerify(bytes,bytes,bytes)`. */
export const PQC_VERIFY_ADDRESS: Hex = "0x0000000000000000000000000000000000000a01";

/** Precompile address for `pqcKeyStatus(address)`. */
export const PQC_KEY_STATUS_ADDRESS: Hex = "0x0000000000000000000000000000000000000a02";

/** Expected ML-DSA-87 public key byte length (FIPS 204). */
export const ML_DSA_87_PUBKEY_BYTES = 2592;

/** Expected ML-DSA-87 signature byte length (FIPS 204). */
export const ML_DSA_87_SIGNATURE_BYTES = 4627;

/** Valid project slug pattern (`^[a-z0-9-]{3,40}$`). */
export const SLUG_REGEX = /^[a-z0-9-]{3,40}$/;

/** Domain separation tags for Forrel signed messages. */
export const MESSAGE_DOMAINS = {
  PUBLISH: "FORREL/v1/PUBLISH",
  ROTATE: "FORREL/v1/ROTATE",
  REVOKE: "FORREL/v1/REVOKE",
} as const;

/** Human-readable labels for release revocation reason codes. */
export const REVOKE_REASONS: Record<RevokeReasonCode, string> = {
  0: "Unspecified",
  1: "Key compromised",
  2: "Critical bug",
  3: "Superseded",
};

/**
 * The live ForrelRegistry on Diana (deployments/diana.json). Used as the default when no
 * registry is configured, so `npx forrel verify` and the live web app work out of the box.
 */
export const DIANA_DEPLOYMENT = {
  registry: "0xd438B0A22F2404C8f10c1dbBBA6cA56B391E997d" as Hex,
  deployedAtBlock: 10921807n,
} as const;
