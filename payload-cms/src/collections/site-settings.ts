import type { CollectionConfig } from "payload";

import { jsonField } from "./shared";

/**
 * 站点全局设置集合：
 * - 当前前端对该集合读取较少，但保留标准入口用于后续运营扩展；
 * - 使用 `config` JSON 承载可扩展配置，避免早期字段过度设计。
 */
export const SiteSettings: CollectionConfig = {
  slug: "site-settings",
  admin: {
    useAsTitle: "id",
    group: "Site",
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
  fields: [jsonField("config", "站点配置", false)],
};
