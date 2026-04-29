import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Eraser, ImageUp, Layers3, ScissorsSquare, Sparkles } from "lucide-react";

import { getToolStageCopy, getToolStageMedia } from "@/config/tool-media";
import { buildWorkspaceToolHref } from "@/lib/workspace-routing";
import type { Locale, LocalizedToolCard } from "@/types/marketing";
import { AdaptiveOverlayCopy } from "@/components/shared/adaptive-overlay-copy";

interface ToolCardProps {
  locale: Locale;
  tool: LocalizedToolCard;
  activeLabel: string;
  inactiveLabel: string;
}

const iconMap = {
  "background-remover": ScissorsSquare,
  "image-upscaler": ImageUp,
  "magic-eraser": Eraser,
  "change-background": Layers3,
  "watermark-remover": Sparkles,
} satisfies Record<string, typeof Sparkles>;

export function ToolCard({ locale, tool, activeLabel, inactiveLabel }: ToolCardProps) {
  const Icon = iconMap[tool.slug as keyof typeof iconMap] ?? Sparkles;
  const media = getToolStageMedia(tool.slug);
  const stageCopy = getToolStageCopy(locale, tool.slug);

  return (
    <article
      data-testid="tool-card"
      data-tool-slug={tool.slug}
      className="group overflow-hidden rounded-[32px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] p-5 shadow-[0_8px_32px_-12px_rgba(0,0,0,0.3)] backdrop-blur-2xl transition-all duration-300 hover:-translate-y-2 hover:border-[color:var(--v0-border-strong)] hover:bg-[color:var(--v0-panel-strong)] hover:shadow-[0_16px_48px_-16px_rgba(0,0,0,0.4)] lg:p-6"
    >
      <div className="relative overflow-hidden rounded-[28px] border border-[color:var(--v0-border-strong)] bg-[color:var(--v0-panel-muted)] shadow-md">
        <div className="relative aspect-[1.08/0.96] overflow-hidden">
          <Image
            src={media.primary.src}
            alt={media.primary.alt}
            fill
            unoptimized
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition-transform duration-700 group-hover:scale-110"
          />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(5,7,11,0.02)_0%,rgba(5,7,11,0.18)_42%,rgba(5,7,11,0.88)_100%)]" />
          <div className="absolute left-5 right-5 top-5 flex items-center justify-between gap-3">
            <span className="rounded-full border border-white/12 bg-black/32 px-4 py-1.5 text-[11px] font-black uppercase tracking-[0.18em] text-[rgba(255,255,255,0.9)] shadow-lg backdrop-blur-md">
              {tool.eyebrow}
            </span>
            <span className={[
              "rounded-full border px-4 py-1.5 text-[11px] font-bold shadow-lg backdrop-blur-md transition-all",
              tool.isActive
                ? "border-emerald-400/30 bg-emerald-400/20 text-emerald-100"
                : "border-white/12 bg-black/32 text-[rgba(255,255,255,0.76)]"
            ].join(" ")}>
              {tool.isActive ? activeLabel : inactiveLabel}
            </span>
          </div>
          <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
            <AdaptiveOverlayCopy
              imageSrc={media.primary.src}
              title={tool.title}
              description={tool.description}
              titleClassName="text-2xl font-bold leading-[1.04] tracking-[-0.045em]"
              descriptionClassName="mt-2.5 max-w-[26rem] text-sm font-medium leading-7"
            />
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[18px] border border-white/12 bg-white/12 text-[rgba(255,255,255,0.92)] shadow-lg backdrop-blur-md transition-all duration-300 group-hover:scale-110 group-hover:bg-white/18">
              <Icon className="h-5 w-5" />
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2.5">
        {tool.tags.slice(0, 3).map((tag) => (
          <span
            key={tag}
            className="rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] px-4 py-2 text-xs font-bold text-[color:var(--v0-text-2)] transition-all duration-200 hover:border-[color:var(--v0-border-strong)] hover:bg-[color:var(--v0-panel)] hover:scale-105"
          >
            {tag}
          </span>
        ))}
      </div>

      {tool.creditSummary || tool.bestFor ? (
        <div className="mt-5 grid gap-2 rounded-[24px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] p-4">
          {tool.creditSummary ? (
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--v0-text-3)]">{tool.creditSummary}</p>
          ) : null}
          {tool.bestFor ? (
            <p className="text-sm font-medium text-[color:var(--v0-text-2)]">{tool.bestFor}</p>
          ) : null}
        </div>
      ) : null}

      <div className="mt-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[color:var(--v0-text-3)]">
          <span>{stageCopy.overlayLabel}</span>
        </div>
        <Link href={buildWorkspaceToolHref(locale, tool.slug)} className="v0-btn v0-btn-secondary group/btn">
          {tool.ctaLabel}
          <ArrowRight className="h-4 w-4 transition-transform group-hover/btn:translate-x-1" />
        </Link>
      </div>
    </article>
  );
}
