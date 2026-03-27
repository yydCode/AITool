import type { Metadata } from "next";

import { env } from "@/config/env";
import { defaultLocale, enabledLocales } from "@/i18n/locales";
import type { Locale, SeoEntry } from "@/types/marketing";

import { localizePath, localeToHreflang, localeToOgLocale } from "./i18n";

export function absoluteUrl(pathname: string): string {
  return new URL(pathname, env.siteUrl).toString();
}

export function buildMetadata(locale: Locale, entry: SeoEntry): Metadata {
  const canonicalPath = localizePath(locale, entry.path);
  const canonicalUrl = absoluteUrl(canonicalPath);
  const languageAlternates = Object.fromEntries(
    enabledLocales.map((targetLocale) => [
      localeToHreflang(targetLocale),
      absoluteUrl(localizePath(targetLocale, entry.path)),
    ]),
  );

  return {
    metadataBase: new URL(env.siteUrl),
    title: entry.title,
    description: entry.description,
    keywords: entry.keywords,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        ...languageAlternates,
        "x-default": absoluteUrl(localizePath(defaultLocale, entry.path)),
      },
    },
    openGraph: {
      title: entry.title,
      description: entry.description,
      url: canonicalUrl,
      siteName: "AITOOL Studio",
      locale: localeToOgLocale(locale),
      type: "website",
      images: [
        {
          url: absoluteUrl(entry.image),
          alt: entry.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: entry.title,
      description: entry.description,
      images: [absoluteUrl(entry.image)],
    },
  };
}
