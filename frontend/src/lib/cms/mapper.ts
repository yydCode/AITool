import { PUBLIC_IMAGE_TOOL_SLUGS } from "@/lib/public-tools";
import type { Locale } from "@/types/marketing";
import type { LocalizedValue } from "@/types/cms";

const DEFAULT_LOCALE: Locale = "en";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function looksLikeSerializedJson(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.startsWith("{") || trimmed.startsWith("[") || trimmed.startsWith('"');
}

/**
 * Payload 里偶尔会出现“本地化对象被序列化成字符串”的脏数据。
 *
 * 这里做有限次数的安全解包，兼容两种常见异常形态：
 * 1. `"{\"en\":\"Title\",\"zh-CN\":\"标题\"}"`；
 * 2. `"{\"en\":\"{\\\"en\\\":\\\"Title\\\",...}\"}"` 这类双重序列化值。
 */
function normalizeSerializedValue(value: unknown): unknown {
  let current = value;

  for (let index = 0; index < 3; index += 1) {
    if (typeof current !== "string" || !looksLikeSerializedJson(current)) {
      return current;
    }

    try {
      current = JSON.parse(current);
    } catch {
      return current;
    }
  }

  return current;
}

function getLocalizedUnknown(value: unknown, locale: Locale): unknown {
  const normalizedValue = normalizeSerializedValue(value);
  if (!isRecord(normalizedValue)) {
    return normalizedValue;
  }

  const hasLocaleShape =
    Object.prototype.hasOwnProperty.call(normalizedValue, locale) ||
    Object.prototype.hasOwnProperty.call(normalizedValue, DEFAULT_LOCALE);

  /**
   * 兼容“非本地化对象”直接入库的场景：
   * - 如果对象本身不含 locale key，视为基础值直接返回；
   * - 只有命中 locale 结构时才走 locale -> en 的回退逻辑。
   */
  if (!hasLocaleShape) {
    return normalizedValue;
  }

  if (normalizedValue[locale] !== undefined && normalizedValue[locale] !== null) {
    return getLocalizedUnknown(normalizedValue[locale], locale);
  }
  if (normalizedValue[DEFAULT_LOCALE] !== undefined && normalizedValue[DEFAULT_LOCALE] !== null) {
    return getLocalizedUnknown(normalizedValue[DEFAULT_LOCALE], locale);
  }
  return null;
}

export function resolveLocalizedValue<T>(value: LocalizedValue<T> | unknown, locale: Locale): T | null {
  const localized = getLocalizedUnknown(value, locale);
  return localized === undefined || localized === null ? null : (localized as T);
}

/**
 * 统一处理 Payload 的本地化字段读取策略：
 * 优先当前 locale，缺失时回退英文。
 */
export function resolveLocalizedString(value: LocalizedValue<string> | unknown, locale: Locale): string | null {
  const localized = resolveLocalizedValue<string>(value, locale);
  if (typeof localized !== "string") {
    return null;
  }
  const trimmed = localized.trim();
  return trimmed ? trimmed : null;
}

export function resolveLocalizedStringArray(value: LocalizedValue<string[]> | unknown, locale: Locale): string[] {
  const localized = resolveLocalizedValue<string[]>(value, locale);
  if (!Array.isArray(localized)) {
    return [];
  }
  return localized
    .filter((entry): entry is string => typeof entry === "string")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

export function resolveLocalizedRecord(value: unknown, locale: Locale): Record<string, unknown> | null {
  const localized = resolveLocalizedValue<Record<string, unknown>>(value, locale);
  if (!isRecord(localized)) {
    return null;
  }
  return localized;
}

export function resolveLocalizedDateString(value: unknown, locale: Locale): string | null {
  const localized = resolveLocalizedValue<string | Date>(value, locale);
  if (localized instanceof Date) {
    return localized.toISOString();
  }
  if (typeof localized === "string") {
    const trimmed = localized.trim();
    return trimmed ? trimmed : null;
  }
  return null;
}

/**
 * Tool landing 页只允许公开图片工具 slug，避免运营误配到内部能力或历史入口。
 */
export function isSupportedToolSlug(slug: string): boolean {
  return PUBLIC_IMAGE_TOOL_SLUGS.includes(slug as (typeof PUBLIC_IMAGE_TOOL_SLUGS)[number]);
}

/**
 * 运营配置里的工具屏蔽列表只接受公开图片工具 slug。
 *
 * 这里做统一清洗，保证：
 * 1. 非字符串值会被忽略；
 * 2. 非公开工具（如 text-generator）不会进入前端渲染决策；
 * 3. 重复 slug 自动去重，避免无意义重复判断。
 */
export function sanitizeToolSlugList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const slugs = value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0 && isSupportedToolSlug(item));

  return Array.from(new Set(slugs));
}

export function resolveOgImage(value: unknown, locale: Locale): string | null {
  const localized = resolveLocalizedValue<Record<string, unknown> | string>(value, locale);
  if (typeof localized === "string") {
    return localized;
  }
  if (!isRecord(localized)) {
    return null;
  }

  const url = localized.url;
  if (typeof url === "string" && url.trim()) {
    return url;
  }
  return null;
}
