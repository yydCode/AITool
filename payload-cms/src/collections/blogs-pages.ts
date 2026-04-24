import type { CollectionConfig } from "payload";

import { localizedTextField, seoMetaField } from "./shared";

/**
 * 博客列表页集合。
 */
export const BlogsPages: CollectionConfig = {
  slug: "blogs-pages",
  admin: {
    useAsTitle: "id",
    group: "Marketing",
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
    seoMetaField("seoMeta", "SEO 元数据", true),
    localizedTextField("badge", "Badge"),
    localizedTextField("title", "标题"),
    localizedTextField("description", "描述"),
    localizedTextField("featureCta", "功能入口文案"),
  ],
};
