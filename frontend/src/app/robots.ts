import type { MetadataRoute } from "next";

import { env } from "@/config/env";
import { getIndexablePaths, getNoIndexPaths } from "@/lib/public-routes";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: getIndexablePaths(),
        disallow: getNoIndexPaths(),
      },
    ],
    sitemap: `${env.siteUrl}/sitemap.xml`,
  };
}
