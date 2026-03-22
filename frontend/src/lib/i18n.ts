import { defaultLocale } from "@/config/marketing";
import type { Locale } from "@/types/marketing";

const ZH_PREFIX = "/zh-cn";

export function getLocalePrefix(locale: Locale): string {
  return locale === "zh-CN" ? ZH_PREFIX : "";
}

export function normalizePathname(pathname: string): string {
  if (!pathname || pathname === "/") {
    return "/";
  }

  const trimmed = pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  return trimmed || "/";
}

export function getLocaleFromPathname(pathname: string): Locale {
  const normalized = normalizePathname(pathname);
  return normalized === ZH_PREFIX || normalized.startsWith(`${ZH_PREFIX}/`) ? "zh-CN" : defaultLocale;
}

export function stripLocalePrefix(pathname: string): string {
  const normalized = normalizePathname(pathname);

  if (normalized === ZH_PREFIX) {
    return "/";
  }

  if (normalized.startsWith(`${ZH_PREFIX}/`)) {
    return normalized.slice(ZH_PREFIX.length) || "/";
  }

  return normalized;
}

export function localizePath(locale: Locale, pathname: string): string {
  const basePath = stripLocalePrefix(pathname);
  const prefix = getLocalePrefix(locale);

  if (basePath === "/") {
    return prefix || "/";
  }

  return `${prefix}${basePath}`;
}

export function swapLocalePath(pathname: string, locale: Locale): string {
  return localizePath(locale, pathname);
}

export function localeToHreflang(locale: Locale): string {
  return locale === "zh-CN" ? "zh-CN" : "en-US";
}

export function localeToOgLocale(locale: Locale): string {
  return locale === "zh-CN" ? "zh_CN" : "en_US";
}
