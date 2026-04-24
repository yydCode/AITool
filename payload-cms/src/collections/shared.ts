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

/**
 * 结构化 SEO 字段组：
 * - 统一字段命名，避免历史 `seo` 自由 JSON 造成结构漂移；
 * - 保留 `keywords/path` 以兼容前端现有 SEO 读模型，后续可在稳定后收敛。
 */
export function seoMetaField(name = "seoMeta", label = "SEO 元数据", required = false): Field {
  return {
    name,
    label,
    type: "group",
    required,
    fields: [
      {
        name: "metaTitle",
        label: "Meta Title",
        type: "text",
        localized: true,
        required: true,
      },
      {
        name: "metaDescription",
        label: "Meta Description",
        type: "textarea",
        localized: true,
        required: true,
      },
      {
        name: "canonical",
        label: "Canonical URL",
        type: "text",
        localized: true,
      },
      {
        name: "keywords",
        label: "Keywords",
        type: "json",
        localized: true,
      },
      {
        name: "path",
        label: "Path",
        type: "text",
        localized: true,
      },
      {
        name: "robots",
        label: "Robots",
        type: "group",
        fields: [
          {
            name: "index",
            label: "允许索引",
            type: "checkbox",
            defaultValue: true,
          },
          {
            name: "follow",
            label: "允许跟踪链接",
            type: "checkbox",
            defaultValue: true,
          },
        ],
      },
      {
        name: "og",
        label: "Open Graph",
        type: "group",
        fields: [
          {
            name: "title",
            label: "OG Title",
            type: "text",
            localized: true,
          },
          {
            name: "description",
            label: "OG Description",
            type: "textarea",
            localized: true,
          },
          {
            name: "image",
            label: "OG Image URL",
            type: "text",
            localized: true,
          },
        ],
      },
      {
        name: "twitter",
        label: "Twitter",
        type: "group",
        fields: [
          {
            name: "card",
            label: "Card Type",
            type: "select",
            defaultValue: "summary_large_image",
            options: [
              {
                label: "Summary",
                value: "summary",
              },
              {
                label: "Summary Large Image",
                value: "summary_large_image",
              },
            ],
          },
        ],
      },
      {
        name: "jsonLd",
        label: "JSON-LD",
        type: "json",
        localized: true,
      },
    ],
  };
}
