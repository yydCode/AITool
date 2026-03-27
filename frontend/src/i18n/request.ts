import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";

import { routing } from "./routing";

/**
 * 当前阶段的文案仍由项目内部的结构化内容模块提供，
 * 这里先给 `next-intl` 建立稳定的 request locale 通道，
 * 让路由、cookie 与客户端 locale 上下文有统一来源。
 *
 * 后续如果要把更多文案直接迁移到 `useTranslations`，
 * 只需要在这里补充真实 messages 加载逻辑即可。
 */
export default getRequestConfig(async ({ requestLocale }) => {
  const requestedLocale = await requestLocale;
  const locale = hasLocale(routing.locales, requestedLocale) ? requestedLocale : routing.defaultLocale;

  return {
    locale,
    messages: {},
  };
});
