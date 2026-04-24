import type { CollectionConfig } from "payload";

import { jsonField, localizedTextField, seoMetaField } from "./shared";

/**
 * 首页内容集合：
 * - 字段命名与 `cms:seed`、前端 `payload-service` 保持一致；
 * - 文案字段使用 localized text；SEO 改为结构化 `seoMeta` 字段组。
 */
export const HomePages: CollectionConfig = {
  slug: "home-pages",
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
    jsonField("primaryCta", "主按钮"),
    jsonField("secondaryCta", "次按钮"),
    localizedTextField("bentoTitle", "能力卡片标题"),
    localizedTextField("bentoDescription", "能力卡片描述"),
    localizedTextField("toolSectionTitle", "工具区标题"),
    localizedTextField("toolSectionDescription", "工具区描述"),
    localizedTextField("examplesTitle", "案例区标题"),
    localizedTextField("examplesDescription", "案例区描述"),
    localizedTextField("finalTitle", "尾部标题"),
    localizedTextField("finalDescription", "尾部描述"),
  ],
};
