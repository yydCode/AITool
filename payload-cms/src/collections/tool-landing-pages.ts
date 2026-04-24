import type { CollectionConfig } from "payload";

import { PUBLIC_IMAGE_TOOL_SLUGS, jsonField, localizedTextField, seoMetaField } from "./shared";

/**
 * 工具落地页集合：
 * - `toolSlug` 是前端查询关键字段，必须强约束到公开工具集合；
 * - 其余营销内容保持本地化可配置。
 */
export const ToolLandingPages: CollectionConfig = {
  slug: "tool-landing-pages",
  admin: {
    useAsTitle: "toolSlug",
    group: "Marketing",
    defaultColumns: ["toolSlug", "updatedAt"],
  },
  versions: {
    drafts: true,
  },
  access: {
    read: () => true,
    create: () => true,
    update: () => true,
    delete: () => true,
  },
  fields: [
    {
      name: "toolSlug",
      label: "工具标识",
      type: "text",
      required: true,
      unique: true,
      index: true,
      validate: (value: unknown) => {
        if (typeof value !== "string") {
          return "toolSlug 必须是字符串";
        }
        if (!PUBLIC_IMAGE_TOOL_SLUGS.includes(value as (typeof PUBLIC_IMAGE_TOOL_SLUGS)[number])) {
          return `toolSlug 仅允许: ${PUBLIC_IMAGE_TOOL_SLUGS.join(", ")}`;
        }
        return true;
      },
    },
    seoMetaField("seoMeta", "SEO 元数据", true),
    localizedTextField("title", "标题"),
    localizedTextField("eyebrow", "眉标"),
    localizedTextField("executeHint", "执行提示"),
    jsonField("faq", "FAQ"),
  ],
};
