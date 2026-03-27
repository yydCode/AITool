import { defineRouting } from "next-intl/routing";

import { defaultLocale, enabledLocales, getLocaleDefinition } from "./locales";

/**
 * 把 locale code 映射成对外可见的 URL 前缀。
 *
 * `next-intl` 内部仍以真实 locale code 作为 `[locale]` 段，
 * 这里的 prefixes 只负责把用户看到的前缀稳定成 `/zh-cn` 这类形式。
 */
const localePrefixes = Object.fromEntries(
  enabledLocales
    .map((locale) => {
      const definition = getLocaleDefinition(locale);
      return definition && definition.pathPrefix ? [locale, definition.pathPrefix] : null;
    })
    .filter((entry): entry is [string, string] => entry !== null),
);

export const routing = defineRouting({
  locales: enabledLocales,
  defaultLocale,
  // 首页必须稳定落在默认语言，避免浏览器语言探测导致 SEO/分享链接抖动。
  localeDetection: false,
  localePrefix: {
    mode: "as-needed",
    prefixes: localePrefixes,
  },
  localeCookie: {
    name: "AITOOL_LOCALE",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  },
});
