import {
  defaultLocale,
  enabledLocales,
  getLocaleDefinition,
  getLocalePrefix as getLocalePrefixFromRegistryValue,
} from "@/i18n/locales";
import type { Locale } from "@/types/marketing";

export function getLocalePrefix(locale: Locale): string {
  return getLocalePrefixFromRegistryValue(locale);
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
  const matchedLocale = enabledLocales
    .map((locale) => {
      const prefix = getLocalePrefixFromRegistryValue(locale);
      return prefix && (normalized === prefix || normalized.startsWith(`${prefix}/`)) ? locale : null;
    })
    .find((locale): locale is Locale => locale !== null);

  return matchedLocale ?? defaultLocale;
}

export function stripLocalePrefix(pathname: string): string {
  const normalized = normalizePathname(pathname);
  const matchedLocale = enabledLocales
    .map((locale) => {
      const prefix = getLocalePrefixFromRegistryValue(locale);
      return prefix && (normalized === prefix || normalized.startsWith(`${prefix}/`)) ? locale : null;
    })
    .find((locale): locale is Locale => locale !== null);

  if (matchedLocale) {
    const prefix = getLocalePrefixFromRegistryValue(matchedLocale);
    if (normalized === prefix) {
      return "/";
    }

    return normalized.slice(prefix.length) || "/";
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
  return getLocaleDefinition(locale)?.hreflang ?? getLocaleDefinition(defaultLocale)?.hreflang ?? "en-US";
}

export function localeToOgLocale(locale: Locale): string {
  return getLocaleDefinition(locale)?.ogLocale ?? getLocaleDefinition(defaultLocale)?.ogLocale ?? "en_US";
}
