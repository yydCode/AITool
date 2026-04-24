import type { CollectionConfig } from "payload";

import { jsonField, localizedTextField, seoMetaField } from "./shared";

/**
 * 价格页集合：
 * - SEO 使用结构化 `seoMeta` 字段组；
 * - 套餐结构、FAQ 继续使用 JSON 保存，便于后续灵活扩展字段。
 */
export const PricingPages: CollectionConfig = {
  slug: "pricing-pages",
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
    localizedTextField("monthlyLabel", "月付标签"),
    localizedTextField("yearlyLabel", "年付标签"),
    localizedTextField("savingsLabel", "节省标签"),
    localizedTextField("note", "备注"),
    jsonField("plans", "套餐配置"),
    localizedTextField("faqTitle", "FAQ 标题"),
    localizedTextField("faqDescription", "FAQ 描述"),
    jsonField("faq", "FAQ 列表"),
    localizedTextField("finalTitle", "尾部标题"),
    localizedTextField("finalDescription", "尾部描述"),
  ],
};
