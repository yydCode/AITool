import type { MetadataRoute } from "next";

import { env } from "@/config/env";
import { defaultLocale, enabledLocales } from "@/i18n/locales";
import { getIndexablePaths } from "@/lib/public-routes";
import { getLocaleFromPathname, localizePath, localeToHreflang, stripLocalePrefix } from "@/lib/i18n";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const publicPaths = getIndexablePaths();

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
