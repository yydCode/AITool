import type { ReactNode } from "react";

interface RevealProps {
  children: ReactNode;
  delay?: number;
  className?: string;
  eager?: boolean;
}

export function Reveal({ children, delay = 0, className = "", eager = false }: RevealProps) {
  /**
   * 这里保留 `Reveal` 这个组件名, 但当前阶段不再承担滚动显隐动画。
   *
   * 原先的 `framer-motion + useInView` 方案在部分浏览器上会把中下半屏区块
   * 卡在隐藏态, 表现为“首屏正常, 往下全是空白背景”。这个问题已经在线上复现,
   * 所以这一层先回退成稳定的普通容器, 优先保证正文内容 100% 可见。
   *
   * `delay` 和 `eager` 继续保留在接口里, 目的是避免页面层批量改动调用方式。
   * 等后续需要重做更稳的入场动画时, 可以在不改调用点的前提下重新接回动画实现。
   */
  void delay;
  void eager;

  return (
    <div className={className}>
      {children}
    </div>
  );
}
