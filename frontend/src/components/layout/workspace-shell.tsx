import type { ReactNode } from "react";

/**
 * 独立工作台壳层。
 *
 * 设计意图：
 * - 与营销站点的 Header/Footer 解耦，避免用户在执行阶段被内容导航干扰；
 * - 通过局部主题变量固定工作台自己的视觉上下文，不受全站主题切换影响；
 * - 作为 `/workspace` 的唯一容器入口，后续可继续承载项目级导航与协作能力。
 */
export function WorkspaceShell({ children }: { children: ReactNode }) {
  return (
    <div className="workspace-app h-[100dvh] min-h-screen overflow-hidden text-[color:var(--v0-text)]">
      {children}
    </div>
  );
}
