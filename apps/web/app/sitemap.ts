import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

/**
 * sitemap.xml: the static, indexable pages. Project and release pages are on-chain data
 * reached from /app/projects, and verdict permalinks are per-hash, so they're not listed.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages: { path: string; priority: number; changeFrequency: "weekly" | "monthly" | "yearly" }[] = [
    { path: "", priority: 1, changeFrequency: "weekly" },
    { path: "/app", priority: 0.9, changeFrequency: "weekly" },
    { path: "/app/verify", priority: 0.9, changeFrequency: "monthly" },
    { path: "/app/projects", priority: 0.7, changeFrequency: "weekly" },
    { path: "/app/new", priority: 0.6, changeFrequency: "monthly" },
    { path: "/app/how-it-works", priority: 0.7, changeFrequency: "monthly" },
    { path: "/docs", priority: 0.8, changeFrequency: "monthly" },
    { path: "/design", priority: 0.3, changeFrequency: "yearly" },
    { path: "/privacy", priority: 0.2, changeFrequency: "yearly" },
    { path: "/terms", priority: 0.2, changeFrequency: "yearly" },
  ];
  const lastModified = new Date();
  return pages.map((p) => ({
    url: `${SITE_URL}${p.path}`,
    lastModified,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));
}
