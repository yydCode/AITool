import { Eraser, ImageIcon, ImageUp, Layers3, ScissorsSquare, Sparkles } from "lucide-react";

import type { V0BentoCard } from "@/config/v0-content";
import { cn } from "@/lib/utils";
import { Marquee } from "@/registry/magicui/marquee";

const bentoIconMap = {
  "cleanup-suite": ScissorsSquare,
  "detail-recovery": ImageUp,
  "scene-restage": Layers3,
  "single-workbench": Sparkles,
  "seo-surface": ImageIcon,
  "magic-eraser": Eraser,
} satisfies Record<string, typeof Sparkles>;

function BentoMarqueeCard({ card }: { card: V0BentoCard }) {
  const Icon = bentoIconMap[card.id as keyof typeof bentoIconMap] ?? Sparkles;

  return (
    <article
      className={cn(
        "group relative h-full w-[320px] rounded-[30px] border border-zinc-800 bg-zinc-900/70 p-6 transition-all duration-300",
        "hover:-translate-y-1 hover:border-zinc-700",
        "md:w-[360px]",
      )}
    >
      <div className="mb-8">
        <div className="mb-4 grid h-11 w-11 place-items-center rounded-2xl bg-cyan-500/10 text-cyan-300">
          <Icon className="h-5 w-5" strokeWidth={1.6} />
        </div>
        <p className="v0-eyebrow">{card.eyebrow}</p>
        <h3 className="mt-4 text-2xl font-semibold leading-[1.03] tracking-[-0.05em] text-white">{card.title}</h3>
        <p className="mt-3 text-sm leading-7 text-zinc-400">{card.description}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {card.points.map((point) => (
          <span key={point} className="rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-300">
            {point}
          </span>
        ))}
      </div>
    </article>
  );
}

/**
 * 首页 Feature Grid 的单排无限滚动版本。
 *
 * 设计意图：
 * 1. 保留原有卡片内容与视觉语言，只替换为单排滚动承载，减少首屏纵向占用。
 * 2. 左右渐隐遮罩用于弱化“首尾边界感”，让滚动更接近产品化的连续信息流。
 * 3. `pauseOnHover` 允许用户停下阅读，避免信息密度高时的可读性下降。
 */
export function HomeBentoMarquee({ cards }: { cards: V0BentoCard[] }) {
  return (
    <div className="relative w-full min-w-0 overflow-hidden">
      <Marquee pauseOnHover className="[--duration:38s] [--gap:1.25rem] py-1 md:[--gap:1.75rem]">
        {cards.map((card) => (
          <BentoMarqueeCard key={card.id} card={card} />
        ))}
      </Marquee>

      <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[color:var(--v0-bg)] to-transparent md:w-32" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[color:var(--v0-bg)] to-transparent md:w-32" />
    </div>
  );
}
