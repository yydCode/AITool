import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Eraser, ImageUp, Layers3, ScissorsSquare, Sparkles } from "lucide-react";

import { getToolStageCopy, getToolStageMedia } from "@/config/tool-media";
import { localizePath } from "@/lib/i18n";
import type { Locale, LocalizedToolCard } from "@/types/marketing";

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
      className="group overflow-hidden rounded-[30px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] p-4 shadow-[var(--v0-shadow)] backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-[color:var(--v0-border-strong)] hover:bg-[color:var(--v0-panel-strong)] lg:p-5"
    >
      <div className="relative overflow-hidden rounded-[26px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)]">
        <div className="relative aspect-[1.08/0.96] overflow-hidden">
          <Image
            src={media.primary.src}
            alt={media.primary.alt}
            fill
            unoptimized
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition duration-500 group-hover:scale-[1.04]"
          />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(5,7,11,0.02)_0%,rgba(5,7,11,0.18)_42%,rgba(5,7,11,0.88)_100%)]" />
          <div className="absolute left-4 right-4 top-4 flex items-center justify-between gap-3">
            <span className="rounded-full border border-white/10 bg-black/28 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-[rgba(255,255,255,0.84)]">
              {tool.eyebrow}
            </span>
            <span className="rounded-full border border-white/10 bg-black/28 px-3 py-1 text-[11px] font-semibold text-[rgba(255,255,255,0.72)]">
              {tool.isActive ? activeLabel : inactiveLabel}
            </span>
          </div>
          <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
            <div>
              <p className="text-2xl font-semibold leading-[1.04] tracking-[-0.045em] text-[rgb(255,255,255)]">{tool.title}</p>
              <p className="mt-2 max-w-[26rem] text-sm leading-7 text-[rgba(255,255,255,0.64)]">{tool.description}</p>
            </div>
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/10 text-[rgba(255,255,255,0.88)] backdrop-blur-md">
              <Icon className="h-5 w-5" />
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {tool.tags.slice(0, 3).map((tag) => (
          <span
            key={tag}
            className="rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] px-3 py-1.5 text-xs font-semibold text-[color:var(--v0-text-2)]"
          >
            {tag}
          </span>
        ))}
      </div>

      <div className="mt-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--v0-text-3)]">
          <span>{stageCopy.overlayLabel}</span>
        </div>
        <Link href={localizePath(locale, `/tools/${tool.slug}`)} className="v0-btn v0-btn-secondary">
          {tool.ctaLabel}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
