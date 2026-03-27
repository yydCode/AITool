"use client";

import type { ReactNode } from "react";
import { motion, useInView } from "framer-motion";
import { useRef, useSyncExternalStore } from "react";

function subscribeToHydration() {
  return () => undefined;
}

export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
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
  if (!hydrated) {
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
