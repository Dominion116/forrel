import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

/** robots.txt: everything public except the hidden component-states review page. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/app/dev/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
