/**
 * The "attack": try to publish a release signed by a key that is NOT the project's signing key.
 * ForrelRegistry must reject it with SignatureInvalid.
 *
 *   npm --workspace=@forrel/contracts run attack              # free dry run (eth_call), sends nothing
 *   npm --workspace=@forrel/contracts run attack -- --send    # broadcasts it, to leave a reverted tx as proof
 *
 * `--send` needs PRIVATE_KEY in contracts/.env and an open EVM window. It spends gas and uses one
 * of the window's transactions. The transaction is expected to fail.
 */
import {
  DIANA_CHAIN_ID,
  DIANA_DEPLOYMENT,
  DIANA_RPC_URL,
  cosmosTxHashOf,
  explorerCosmosTxUrl,
  encodePublishMsg,
  forrelRegistryAbi,
  generateSeed,
  keypairFromSeed,
  metaHashOf,
  signMessage,
  toHex,
  type Hex,
} from "@forrel/core";
import {
  BaseError,
  ContractFunctionRevertedError,
  createPublicClient,
  createWalletClient,
  defineChain,
  http,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";

const SLUG = process.env.FORREL_PROJECT_SLUG ?? "forrel-demo";
const send = process.argv.includes("--send");
const registry = DIANA_DEPLOYMENT.registry;

const chain = defineChain({
  id: DIANA_CHAIN_ID,
  name: "QoreChain Diana",
  nativeCurrency: { name: "QOR", symbol: "QOR", decimals: 18 },
  rpcUrls: { default: { http: [DIANA_RPC_URL] } },
});
const publicClient = createPublicClient({ chain, transport: http(DIANA_RPC_URL) });

async function main() {
  const project = (await publicClient.readContract({
    address: registry,
    abi: forrelRegistryAbi,
    functionName: "getProjectBySlug",
    args: [SLUG],
  })) as { projectId: Hex; nextSeq: bigint };

  // A fresh, valid ML-DSA-87 key that the project has never seen.
  const attacker = keypairFromSeed(generateSeed());
  const version = `forged-${Date.now()}`;
  const artifactHash = toHex(generateSeed()) as Hex;
  const metaHash = metaHashOf(undefined);
  const message = encodePublishMsg({
    chainId: DIANA_CHAIN_ID,
    registry,
    projectId: project.projectId,
    seq: project.nextSeq,
    version,
    artifactHash,
    metaHash,
  });
  const signature = toHex(signMessage(message.bytes, attacker.secretKey));
  const args = [project.projectId, version, artifactHash, metaHash, signature] as const;

  try {
    await publicClient.simulateContract({ address: registry, abi: forrelRegistryAbi, functionName: "publish", args });
    throw new Error("UNEXPECTED: the registry accepted a forged signature.");
  } catch (err) {
    const revert =
      err instanceof BaseError ? err.walk((e) => e instanceof ContractFunctionRevertedError) : null;
    const name = revert instanceof ContractFunctionRevertedError ? revert.data?.errorName : undefined;
    if (name !== "SignatureInvalid") throw err;
    console.log(`Dry run: forged publish to "${SLUG}" is rejected with SignatureInvalid.`);
  }

  if (!send) {
    console.log("Nothing was sent. Add --send to leave a reverted transaction on the explorer.");
    return;
  }

  const key = process.env.PRIVATE_KEY as Hex | undefined;
  if (!key || /^0x0+$/.test(key)) throw new Error("Set PRIVATE_KEY in contracts/.env.");
  const wallet = createWalletClient({ account: privateKeyToAccount(key), chain, transport: http(DIANA_RPC_URL) });
  // An explicit gas limit skips estimation, which would otherwise refuse to send a reverting call.
  // Keep it modest: the EVM window reserves gas × fee up front from its value budget, and the
  // rejected publish stops at pqcVerify, long before the SSTORE2 write a real publish pays for.
  const gas = BigInt(process.env.ATTACK_GAS ?? "1200000");
  const hash = await wallet.writeContract({
    address: registry,
    abi: forrelRegistryAbi,
    functionName: "publish",
    args,
    gas,
  });
  console.log(`Sent: ${hash}`);
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  console.log(`Receipt status: ${receipt.status} (expected: reverted), block ${receipt.blockNumber}`);
  const cosmos = await cosmosTxHashOf(hash).catch(() => null);
  if (cosmos) console.log(`Explorer (switch to Testnet): ${explorerCosmosTxUrl(cosmos)}`);
  if (receipt.status !== "reverted") process.exitCode = 1;
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
