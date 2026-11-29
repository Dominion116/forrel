import { DIANA_EXPLORER_URL, cosmosTxHashOf, explorerCosmosTxUrl } from "@forrel/core";
import type { NextRequest } from "next/server";

/**
 * `/tx/<evm hash>` → QoreChain explorer.
 *
 * The explorer indexes transactions by their Cosmos hash, while the app and the chain know the EVM
 * hash. Look the Cosmos hash up server-side (the REST API sends no CORS headers) and redirect.
 * Unknown or still-unindexed hashes go to the explorer home rather than a dead link.
 */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ hash: string }> }) {
  const { hash } = await ctx.params;
  const cosmos = await cosmosTxHashOf(hash).catch(() => null);
  if (!cosmos) return Response.redirect(DIANA_EXPLORER_URL, 307);
  // The EVM → Cosmos mapping never changes once indexed.
  return new Response(null, {
    status: 308,
    headers: {
      Location: explorerCosmosTxUrl(cosmos),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
