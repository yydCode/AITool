import { localizePath } from "@/lib/i18n";
import type { Locale } from "@/types/marketing";

/**
 * 统一工作台工具入口生成器。
 *
 * 设计意图：
 * - 统一所有“打开工具”入口到同一个工作台页面；
 * - 通过 query 参数携带默认工具，保留 SEO 详情页与执行页解耦；
 * - 避免在多个组件里手写字符串拼接导致路由分叉。
 */
export function buildWorkspaceToolHref(locale: Locale, toolSlug: string): string {
  const basePath = localizePath(locale, "/workspace");
  const search = new URLSearchParams({ tool: toolSlug });
  return `${basePath}?${search.toString()}`;
}

export function buildWorkspaceCapabilityHref(locale: Locale, capabilitySlug: string): string {
  const basePath = localizePath(locale, "/workspace");
  const search = new URLSearchParams({ capability: capabilitySlug });
  return `${basePath}?${search.toString()}`;
}
