import type { Metadata } from "next";

import { env } from "@/config/env";
import type { Locale, SeoEntry } from "@/types/marketing";

import { localizePath, localeToHreflang, localeToOgLocale } from "./i18n";

export function absoluteUrl(pathname: string): string {
  return new URL(pathname, env.siteUrl).toString();
}

export function buildMetadata(locale: Locale, entry: SeoEntry): Metadata {
  const canonicalPath = localizePath(locale, entry.path);
  const canonicalUrl = absoluteUrl(canonicalPath);

  return {
    metadataBase: new URL(env.siteUrl),
    title: entry.title,
    description: entry.description,
    keywords: entry.keywords,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        [localeToHreflang("en")]: absoluteUrl(localizePath("en", entry.path)),
        [localeToHreflang("zh-CN")]: absoluteUrl(localizePath("zh-CN", entry.path)),
        "x-default": absoluteUrl(localizePath("en", entry.path)),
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
