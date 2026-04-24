import type { CollectionConfig } from "payload";

import { jsonField, localizedTextField, seoMetaField } from "./shared";

/**
 * FAQ 页面集合。
 */
export const FaqPages: CollectionConfig = {
  slug: "faq-pages",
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
    localizedTextField("title", "标题"),
    localizedTextField("subtitle", "副标题"),
    jsonField("items", "FAQ 列表"),
  ],
};
