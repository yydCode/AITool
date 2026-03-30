/**
 * 多语种注册表。
 *
 * 这里是整个前端多语体系的单一事实来源：
 * 1. 决定哪些语言已启用、哪些只是预留 scaffold。
 * 2. 决定每种语言对应的公开 URL 前缀与 SEO 标识。
 * 3. 决定字体策略与未来 RTL 能力位。
 *
 * 约束：
 * - 默认语言 `en` 必须保持无前缀，保证现有公开链接兼容。
 * - 只有 `enabled=true` 的语言才进入真实路由、SEO 和 sitemap。
 * - `pathPrefix` 一律使用用户可见前缀，而不是内部 locale code。
 */
export type FontProfile = "latin" | "cjk" | "southeast-asia";

export interface LocaleDefinition {
  code: string;
  label: string;
  htmlLang: string;
  hreflang: string;
  ogLocale: string;
  pathPrefix: string;
  enabled: boolean;
  rtl: boolean;
  fontProfile: FontProfile;
}

export const localeRegistry = [
  {
    code: "en",
    label: "English",
    htmlLang: "en",
    hreflang: "en-US",
    ogLocale: "en_US",
    pathPrefix: "",
    enabled: true,
    rtl: false,
    fontProfile: "latin",
  },
  {
    code: "zh-CN",
    label: "中文",
    htmlLang: "zh-CN",
    hreflang: "zh-CN",
    ogLocale: "zh_CN",
    pathPrefix: "/zh-cn",
    enabled: true,
    rtl: false,
    fontProfile: "cjk",
  },
  {
    code: "fr",
    label: "Français",
    htmlLang: "fr",
    hreflang: "fr-FR",
    ogLocale: "fr_FR",
    pathPrefix: "/fr",
    enabled: true,
    rtl: false,
    fontProfile: "latin",
  },
  {
    code: "es",
    label: "Español",
    htmlLang: "es",
    hreflang: "es-ES",
    ogLocale: "es_ES",
    pathPrefix: "/es",
    enabled: true,
    rtl: false,
    fontProfile: "latin",
  },
  {
    code: "ja",
    label: "日本語",
    htmlLang: "ja",
    hreflang: "ja-JP",
    ogLocale: "ja_JP",
    pathPrefix: "/ja",
    enabled: false,
    rtl: false,
    fontProfile: "cjk",
  },
  {
    code: "vi",
    label: "Tiếng Việt",
    htmlLang: "vi",
    hreflang: "vi-VN",
    ogLocale: "vi_VN",
    pathPrefix: "/vi",
    enabled: false,
    rtl: false,
    fontProfile: "southeast-asia",
  },
] as const satisfies readonly LocaleDefinition[];

export type LocaleCode = (typeof localeRegistry)[number]["code"];
export type Locale = Extract<(typeof localeRegistry)[number], { enabled: true }>["code"];

export const defaultLocale: Locale = "en";

export const allLocales = localeRegistry.map((definition) => definition.code) as LocaleCode[];

export const enabledLocales = localeRegistry
  .filter((definition) => definition.enabled)
  .map((definition) => definition.code) as Locale[];

export function getLocaleDefinition(locale: string): LocaleDefinition | null {
  return localeRegistry.find((definition) => definition.code === locale) ?? null;
}

export function isKnownLocale(locale: string): locale is LocaleCode {
  return getLocaleDefinition(locale) !== null;
}

export function isEnabledLocale(locale: string): locale is Locale {
  const definition = getLocaleDefinition(locale);
  return definition?.enabled ?? false;
}

export function getLocalePrefix(locale: Locale): string {
  return getLocaleDefinition(locale)?.pathPrefix ?? "";
}
