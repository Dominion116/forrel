/**
 * Canonical site URL for metadata, robots.txt and sitemap.xml (server-side only).
 * NEXT_PUBLIC_SITE_URL wins; on Vercel the production domain is used; locally localhost.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/+$/, "");
