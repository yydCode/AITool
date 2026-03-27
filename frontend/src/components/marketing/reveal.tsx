"use client";

import type { ReactNode } from "react";
import { motion, useInView } from "framer-motion";
import { useRef, useSyncExternalStore } from "react";

function subscribeToHydration() {
  return () => undefined;
}

interface RevealProps {
  children: ReactNode;
  delay?: number;
  className?: string;
  eager?: boolean;
}

export function Reveal({ children, delay = 0, className = "", eager = false }: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const hydrated = useSyncExternalStore(subscribeToHydration, () => true, () => false);

  /**
   * 生产环境静态页面中, `framer-motion + useInView` 的初始样式可能和服务端 HTML 不一致,
   * 会触发 hydration mismatch。
   *
   * 这里先让首屏在服务端和客户端首渲染都走同一个普通 `div`,
   * 等挂载完成后再启用动画, 保证首屏结构稳定。
   */
  if (!hydrated || eager) {
    /**
     * `eager` 专门给首屏关键内容使用。
     *
     * 有些用户设备和浏览器组合下, `useInView` 会在首屏阶段短暂拿不到可见态,
     * 导致内容虽然已经占位, 但因为 `motion` 初始值是 `opacity: 0`
     * 看起来像“页面空了一大块”。
     *
     * 对首页 Hero、工作台首屏标题、登录注册主卡片这类必须立即可见的区域,
     * 我们直接回退到普通容器, 优先保证内容稳定显示, 再把滚动显隐动画留给下方非关键区块。
     */
    return (
      <div ref={ref} className={className}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
