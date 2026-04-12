import type { CollectionConfig } from "payload";

import { jsonField } from "./shared";

/**
 * 运营配置集合：
 * - 与前端 `CmsOpsConfigViewModel` 对齐，承载公告条、活动位、关键词和实验配置；
 * - 当前阶段保持 JSON 承载，后续可按需求拆细字段并补充约束。
 */
export const OpsConfigs: CollectionConfig = {
  slug: "ops-configs",
  admin: {
    useAsTitle: "id",
    group: "Operations",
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
    jsonField("hiddenToolSlugs", "隐藏工具列表"),
    jsonField("announcementBar", "公告条"),
    jsonField("campaignSlots", "活动位"),
    jsonField("keywordSets", "关键词集合"),
    jsonField("redirects", "重定向"),
    jsonField("experiments", "实验配置"),
  ],
};
