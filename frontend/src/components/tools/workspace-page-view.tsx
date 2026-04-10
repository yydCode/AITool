import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { fetchTools } from "@/services/tools";
import type { Locale } from "@/types/marketing";

import { UnifiedWorkspacePageView } from "./unified-workspace-page-view";

interface WorkspacePageViewProps {
  locale: Locale;
  initialToolSlug?: string | null;
}

/**
 * 独立工作台页面容器（Server Component）。
 *
 * 这里保留服务端预取工具目录，确保进入 `/workspace` 后首屏即可渲染工具导航，
 * 不需要等待客户端二次请求再显示执行区骨架。
 */
export async function WorkspacePageView({ locale, initialToolSlug = null }: WorkspacePageViewProps) {
  const tools = await fetchTools(locale);

  return (
    <WorkspaceShell>
      <UnifiedWorkspacePageView locale={locale} tools={tools} initialToolSlug={initialToolSlug} />
    </WorkspaceShell>
  );
}
