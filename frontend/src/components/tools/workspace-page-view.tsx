import { WorkspaceShell } from "@/components/layout/workspace-shell";

import { FigmaWorkspacePageView } from "./figma-workspace-page-view";

interface WorkspacePageViewProps {
  initialToolSlug?: string | null;
}

/**
 * 独立工作台页面容器（Server Component）。
 *
 * 当前按要求直接挂载 Figma 原型页面，不再依赖后端工具详情预取。
 */
export function WorkspacePageView({ initialToolSlug = null }: WorkspacePageViewProps) {
  return (
    <WorkspaceShell>
      <FigmaWorkspacePageView initialToolSlug={initialToolSlug} />
    </WorkspaceShell>
  );
}
