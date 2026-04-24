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
    // 单工具营销页已下线，避免把 `/tools/{slug}` 纳入索引路径。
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
