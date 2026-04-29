"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";

import { getToolStageMedia } from "@/config/tool-media";
import { getV0SiteCopy, getV0ToolCopy } from "@/config/v0-content";
import { PUBLIC_IMAGE_TOOL_SLUGS } from "@/lib/public-tools";
import { buildWorkspaceToolHref } from "@/lib/workspace-routing";
import type { Locale } from "@/types/marketing";

const AUTOPLAY_MS = 4200;

const WORKFLOW_SUMMARY_COPY: Record<
  Locale,
  {
    stageEyebrow: string;
    activeEyebrow: string;
    workflowEyebrow: string;
    workflowSteps: string[];
  }
> = {
  en: {
    stageEyebrow: "Stage framing",
    activeEyebrow: "Current result stage",
    workflowEyebrow: "Workflow summary",
    workflowSteps: ["Pick a tool", "Preview the result direction", "Enter workspace to run"],
  },
  "zh-CN": {
    stageEyebrow: "结果舞台",
    activeEyebrow: "当前预览",
    workflowEyebrow: "工作流摘要",
    workflowSteps: ["选择工具入口", "先看结果方向", "进入工作台执行"],
  },
  fr: {
    stageEyebrow: "Cadre de scène",
    activeEyebrow: "Aperçu actif",
    workflowEyebrow: "Résumé du workflow",
    workflowSteps: ["Choisir l’outil", "Prévisualiser le résultat", "Entrer dans le workspace"],
  },
  es: {
    stageEyebrow: "Marco de escena",
    activeEyebrow: "Vista activa",
    workflowEyebrow: "Resumen del flujo",
    workflowSteps: ["Elige una herramienta", "Previsualiza el resultado", "Entra al workspace"],
  },
};

export function HomeHeroShowcase({ locale }: { locale: Locale }) {
  const siteCopy = getV0SiteCopy(locale).home;
  const summaryCopy = WORKFLOW_SUMMARY_COPY[locale];
  const tools = useMemo(
    () =>
      PUBLIC_IMAGE_TOOL_SLUGS.flatMap((slug) => {
        const tool = getV0ToolCopy(locale, slug);
        return tool ? [tool] : [];
      }),
    [locale],
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [slideIndex, setSlideIndex] = useState(0);
  const [autoplayPaused, setAutoplayPaused] = useState(false);

  const visibleIndex = hoveredIndex ?? activeIndex;
  const activeTool = tools[visibleIndex] ?? tools[0];
  const slides = useMemo(() => {
    if (!activeTool) {
      return [];
    }
    const media = getToolStageMedia(activeTool.slug);
    return [media.primary, media.secondary, media.accent];
  }, [activeTool]);

  useEffect(() => {
    if (slides.length <= 1 || autoplayPaused) {
      return undefined;
    }

    const interval = window.setInterval(() => {
      setSlideIndex((current) => (current + 1) % slides.length);
    }, AUTOPLAY_MS);

    return () => window.clearInterval(interval);
  }, [slides, autoplayPaused]);

  if (!activeTool || slides.length === 0) {
    return null;
  }

  return (
    <div className="v0-gradient-border v0-grid-backdrop rounded-[36px] border border-white/10 bg-[linear-gradient(180deg,rgba(13,17,26,0.82),rgba(9,13,20,0.95))] p-3 shadow-[0_48px_120px_-60px_rgba(0,0,0,0.72)] backdrop-blur-2xl sm:p-4 lg:p-5">
      <div className="grid gap-4 lg:grid-cols-[0.88fr_1.18fr_0.9fr] lg:items-stretch">
        <div className="flex flex-col gap-3 rounded-[28px] border border-white/10 bg-white/[0.03] p-4 sm:p-5 lg:pr-4">
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-cyan-200/72">{summaryCopy.stageEyebrow}</p>
            <h2
              className="max-w-[18ch] text-balance text-[1.7rem] font-semibold leading-[0.94] tracking-[-0.05em] text-white sm:text-[2rem]"
              style={{ fontFamily: "var(--font-cal-sans), sans-serif" }}
            >
              {siteCopy.stageTitle}
            </h2>
            <p className="max-w-[34ch] text-sm leading-6 text-zinc-300">{siteCopy.stageDescription}</p>
          </div>

          <div className="rounded-[24px] border border-white/10 bg-black/20 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-400">{summaryCopy.activeEyebrow}</p>
            <h3 className="mt-2 text-xl font-semibold tracking-[-0.04em] text-white">{activeTool.stageTitle}</h3>
            <p className="mt-2 text-sm leading-6 text-zinc-300">{activeTool.stageDescription}</p>
          </div>

          <div className="rounded-[24px] border border-white/10 bg-black/20 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-400">{summaryCopy.workflowEyebrow}</p>
            <div className="mt-3 grid gap-2">
              {summaryCopy.workflowSteps.map((step, index) => (
                <div key={step} className="flex items-center gap-3 rounded-2xl border border-white/8 bg-white/[0.02] px-3 py-2.5">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-cyan-300/25 bg-cyan-300/10 text-xs font-semibold text-cyan-100">
                    0{index + 1}
                  </span>
                  <span className="text-sm text-zinc-200">{step}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div
          className="rounded-[28px] border border-white/10 bg-black/20 p-3 sm:p-4"
          onMouseEnter={() => setAutoplayPaused(true)}
          onMouseLeave={() => setAutoplayPaused(false)}
        >
          <div className="relative aspect-[1.22/1] overflow-hidden rounded-[26px] sm:aspect-[1.32/0.96]">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeTool.slug}-${slideIndex}-${slides[slideIndex]?.src ?? "fallback"}`}
                initial={{ opacity: 0, scale: 1.03 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.985 }}
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0"
              >
                <Image
                  src={slides[slideIndex]?.src ?? slides[0].src}
                  alt={slides[slideIndex]?.alt ?? slides[0].alt}
                  fill
                  unoptimized
                  priority
                  sizes="(max-width: 1024px) 100vw, 55vw"
                  className="object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(6,9,18,0.04)_0%,rgba(6,9,18,0.02)_55%,rgba(6,9,18,0.28)_100%)]" />
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="mt-3 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold tracking-[-0.04em] text-white">{activeTool.title}</p>
              <p className="mt-1 max-w-[42ch] text-sm leading-6 text-zinc-300">{activeTool.description}</p>
            </div>
            <div className="mt-1 flex shrink-0 items-center gap-2">
              {slides.map((slide, index) => (
                <button
                  key={`${activeTool.slug}-${slide.src}`}
                  type="button"
                  aria-label={`${activeTool.title} slide ${index + 1}`}
                  className={[
                    "h-2 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300",
                    index === slideIndex ? "w-8 bg-slate-100" : "w-2 bg-slate-400/50 hover:bg-slate-300/80",
                  ].join(" ")}
                  onFocus={() => setAutoplayPaused(true)}
                  onBlur={() => setAutoplayPaused(false)}
                  onClick={() => setSlideIndex(index)}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-[28px] border border-white/10 bg-white/[0.03] p-2 sm:p-3">
          <div className="space-y-2">
            {tools.map((tool, index) => {
              const isActive = index === visibleIndex;
              return (
                <Link
                  key={tool.slug}
                  href={buildWorkspaceToolHref(locale, tool.slug)}
                  className={[
                    "group block w-full rounded-[22px] border px-4 py-3 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50",
                    isActive
                      ? "border-cyan-300/35 bg-cyan-300/10 shadow-[0_20px_50px_-36px_rgba(103,232,249,0.75)]"
                      : "border-white/8 bg-black/10 hover:border-white/15 hover:bg-white/[0.04]",
                  ].join(" ")}
                  aria-current={isActive ? "true" : undefined}
                  onMouseEnter={() => {
                    setAutoplayPaused(true);
                    setHoveredIndex(index);
                    setSlideIndex(0);
                  }}
                  onMouseLeave={() => {
                    setAutoplayPaused(false);
                    setHoveredIndex(null);
                    setSlideIndex(0);
                  }}
                  onFocus={() => {
                    setAutoplayPaused(true);
                    setHoveredIndex(index);
                    setSlideIndex(0);
                  }}
                  onBlur={() => {
                    setAutoplayPaused(false);
                    setHoveredIndex(null);
                    setSlideIndex(0);
                  }}
                  onClick={() => {
                    setActiveIndex(index);
                    setHoveredIndex(index);
                    setSlideIndex(0);
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span
                        className={[
                          "block text-lg font-semibold leading-6 tracking-[-0.035em] transition-colors duration-200 sm:text-[1.15rem]",
                          isActive ? "text-white" : "text-zinc-200",
                        ].join(" ")}
                      >
                        {tool.title}
                      </span>
                      <span
                        className={[
                          "mt-1.5 block text-sm leading-5 transition-colors duration-200",
                          isActive ? "text-zinc-200" : "text-zinc-400 group-hover:text-zinc-300",
                        ].join(" ")}
                      >
                        {tool.stageTitle}
                      </span>
                    </div>
                    <span
                      className={[
                        "mt-0.5 shrink-0 rounded-full border px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.18em]",
                        isActive ? "border-cyan-200/30 bg-cyan-200/10 text-cyan-100" : "border-white/10 text-zinc-400",
                      ].join(" ")}
                    >
                      Go
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
