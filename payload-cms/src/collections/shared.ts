import type { Field } from "payload";

/**
 * 对外公开的图片工具 slug 清单：
 * - 与前端公开工具目录保持一致；
 * - 用于 CMS `tool-landing-pages` 的枚举校验，避免写入非法工具页。
 */
export const PUBLIC_IMAGE_TOOL_SLUGS = [
  "background-remover",
  "image-upscaler",
  "magic-eraser",
  "change-background",
  "watermark-remover",
] as const;

/**
 * CMS 多语言配置：
 * - 与前端 i18n locale 列表保持一致，减少跨系统语言映射分歧。
 */
export const SUPPORTED_LOCALES = ["en", "zh-CN", "fr", "es"] as const;

export function localizedTextField(name: string, label: string, required = false): Field {
  return {
    name,
    label,
    type: "text",
    localized: true,
    required,
  };
}

export function localizedJsonField(name: string, label: string, required = false): Field {
  return {
    name,
    label,
    type: "json",
    localized: true,
    required,
  };
}

export function jsonField(name: string, label: string, required = false): Field {
  return {
    name,
    label,
    type: "json",
    required,
  };
}
