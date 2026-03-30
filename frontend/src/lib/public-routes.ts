import { getLocaleMessages } from "@/config/marketing";
import { enabledLocales } from "@/i18n/locales";
import type { Locale } from "@/types/marketing";

import { localizePath } from "./i18n";

function getIndexablePathsForLocale(locale: Locale): string[] {
  const messages = getLocaleMessages(locale);

  return [
    messages.home.seo.path,
    messages.pricing.seo.path,
    messages.workspaceHome.seo.path,
    "/faq",
    "/blogs",
    ...Object.values(messages.tools).map((entry) => entry.seo.path),
  ].map((path) => localizePath(locale, path));
}

function getNoIndexPathsForLocale(locale: Locale): string[] {
  const messages = getLocaleMessages(locale);

  return [messages.auth.login.seo.path, messages.auth.register.seo.path].map((path) => localizePath(locale, path));
}

function dedupe(paths: string[]): string[] {
  return Array.from(new Set(paths));
}

export function getIndexablePaths(): string[] {
  return dedupe(enabledLocales.flatMap((locale) => getIndexablePathsForLocale(locale)));
}

export function getNoIndexPaths(): string[] {
  return dedupe(enabledLocales.flatMap((locale) => getNoIndexPathsForLocale(locale)));
}
