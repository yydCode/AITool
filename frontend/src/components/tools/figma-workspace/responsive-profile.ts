import type { WorkspaceDensity, WorkspaceViewportMode } from "./Sidebar";

interface ResolveWorkspaceDensityParams {
  width: number;
  height: number;
}

/**
 * 工作台密度必须同时看宽度和高度：
 * - 只看宽度会让“宽但矮”的显示器误判成 regular，底部被截断；
 * - 只看高度又会让大屏桌面过早进入紧凑模式。
 */
export function resolveWorkspaceDensity({ width, height }: ResolveWorkspaceDensityParams): WorkspaceDensity {
  if (width <= 1366 || height <= 960) {
    return "compact";
  }

  if (width < 1536 || height <= 980) {
    return "condensed";
  }

  return "regular";
}

/**
 * 视口模式负责控制骨架结构：
 * - desktop: 经典左栏 + 主画布 + 右参数栏
 * - stacked: 左栏收成顶部带，主区与参数区改成纵向
 * - mobile: 单列堆叠，优先保证任务路径完整
 */
export function resolveWorkspaceViewportMode({ width }: ResolveWorkspaceDensityParams): WorkspaceViewportMode {
  if (width <= 767) {
    return "mobile";
  }

  if (width <= 1024) {
    return "stacked";
  }

  return "desktop";
}

export type { ResolveWorkspaceDensityParams };
