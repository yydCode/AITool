import type { MetadataRoute } from "next";

import { env } from "@/config/env";
import { getIndexablePaths } from "@/lib/public-routes";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const publicPaths = getIndexablePaths();

  return publicPaths.map((path) => ({
    url: new URL(path, env.siteUrl).toString(),
    lastModified: now,
    changeFrequency: "daily",
    priority: path === "/" || path === "/zh-cn" ? 1 : 0.8,
  }));
}
