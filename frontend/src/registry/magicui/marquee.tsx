import * as React from "react";

import { cn } from "@/lib/utils";

export interface MarqueeProps extends React.HTMLAttributes<HTMLDivElement> {
  reverse?: boolean;
  pauseOnHover?: boolean;
  children: React.ReactNode;
}

/**
 * MagicUI 风格无限滚动容器（Marquee）。
 *
 * 设计约束：
 * 1. 保持和常见 MagicUI API 一致：支持 `reverse`、`pauseOnHover`、`[--duration:*]`。
 * 2. 通过双轨道复制内容实现无缝循环，避免首尾跳变。
 * 3. 动画速度与间距由 CSS 变量驱动，业务层只需传 className 即可快速调参。
 */
export function Marquee({ className, reverse = false, pauseOnHover = false, children, ...props }: MarqueeProps) {
  const items = React.Children.toArray(children);

  return (
    <div
      {...props}
      className={cn("group flex w-full min-w-0 gap-[var(--gap)] overflow-hidden [--duration:40s] [--gap:1rem]", className)}
    >
      <div
        className={cn(
          "flex w-max shrink-0 items-stretch gap-[var(--gap)] animate-marquee",
          reverse && "[animation-direction:reverse]",
          pauseOnHover && "group-hover:[animation-play-state:paused]",
        )}
      >
        {items.map((item, index) => (
          <div key={`marquee-a-${index}`} className="shrink-0">
            {item}
          </div>
        ))}
      </div>
      <div
        aria-hidden="true"
        className={cn(
          "flex w-max shrink-0 items-stretch gap-[var(--gap)] animate-marquee",
          reverse && "[animation-direction:reverse]",
          pauseOnHover && "group-hover:[animation-play-state:paused]",
        )}
      >
        {items.map((item, index) => (
          <div key={`marquee-b-${index}`} className="shrink-0">
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}
