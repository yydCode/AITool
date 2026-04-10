import type { MetadataRoute } from "next";

import { env } from "@/config/env";
import { defaultLocale, enabledLocales } from "@/i18n/locales";
import { listCmsBlogPathsForSitemap } from "@/lib/cms/payload-service";
import { getIndexablePaths } from "@/lib/public-routes";
import { getLocaleFromPathname, localizePath, localeToHreflang, stripLocalePrefix } from "@/lib/i18n";

function dedupePaths(paths: string[]): string[] {
  return Array.from(new Set(paths));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const cmsBlogPaths = await listCmsBlogPathsForSitemap();
  const publicPaths = dedupePaths([...getIndexablePaths(), ...cmsBlogPaths]);

  return publicPaths.map((path) => {
    const logicalPath = stripLocalePrefix(path);
    const locale = getLocaleFromPathname(path);
    const languageAlternates = Object.fromEntries(
      enabledLocales.map((targetLocale) => [
        localeToHreflang(targetLocale),
        new URL(localizePath(targetLocale, logicalPath), env.siteUrl).toString(),
      ]),
    );

    return {
      url: new URL(path, env.siteUrl).toString(),
      lastModified: now,
      changeFrequency: "daily",
      priority: logicalPath === "/" && locale === defaultLocale ? 1 : 0.8,
      alternates: {
        languages: languageAlternates,
      },
    };
  });
}
