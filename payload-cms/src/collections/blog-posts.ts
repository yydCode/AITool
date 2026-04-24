import type { CollectionConfig } from "payload";

import { localizedJsonField, localizedTextField, seoMetaField } from "./shared";

/**
 * 博客文章集合：
 * - `slug` 使用本地化 text，兼容现有 where 查询（locale=en）；
 * - `publishedAt` 使用 date 以支持服务端排序。
 */
export const BlogPosts: CollectionConfig = {
  slug: "blog-posts",
  admin: {
    useAsTitle: "slug",
    group: "Marketing",
    defaultColumns: ["slug", "publishedAt", "updatedAt"],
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
      name: "slug",
      label: "文章 Slug",
      type: "text",
      localized: true,
      required: true,
      index: true,
    },
    {
      name: "publishedAt",
      label: "发布时间",
      type: "date",
      required: true,
      index: true,
      admin: {
        date: {
          pickerAppearance: "dayAndTime",
        },
      },
    },
    localizedTextField("title", "标题", true),
    localizedTextField("summary", "摘要", true),
    localizedTextField("body", "正文", true),
    localizedJsonField("tags", "标签"),
    seoMetaField("seoMeta", "SEO 元数据", true),
  ],
};
