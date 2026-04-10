"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";

import { getToolStageMedia } from "@/config/tool-media";
import { getV0ToolCopy } from "@/config/v0-content";
import { PUBLIC_IMAGE_TOOL_SLUGS } from "@/lib/public-tools";
import { buildWorkspaceToolHref } from "@/lib/workspace-routing";
import type { Locale } from "@/types/marketing";

const AUTOPLAY_MS = 4200;

export function HomeHeroShowcase({ locale }: { locale: Locale }) {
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
    <div className="v0-gradient-border v0-grid-backdrop rounded-[44px] border border-white/10 bg-[linear-gradient(180deg,rgba(13,17,26,0.82),rgba(9,13,20,0.94))] p-4 shadow-[0_48px_120px_-60px_rgba(0,0,0,0.72)] backdrop-blur-2xl lg:p-6">
      <div className="grid gap-8 lg:grid-cols-[0.62fr_1.28fr_0.78fr] lg:items-center">
        <div className="px-2 lg:pr-2">
          <h2
            className="max-w-[280px] text-4xl font-semibold leading-[0.88] tracking-[-0.08em] text-white sm:text-[4rem]"
            style={{ fontFamily: "var(--font-cal-sans), sans-serif" }}
          >
            {activeTool.title}
          </h2>
        </div>

        <div onMouseEnter={() => setAutoplayPaused(true)} onMouseLeave={() => setAutoplayPaused(false)}>
          <div className="relative aspect-[1.34/0.94] overflow-hidden rounded-[32px]">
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

          <div className="mt-4 flex items-center justify-center gap-2">
            {slides.map((slide, index) => (
              <button
                key={`${activeTool.slug}-${slide.src}`}
                type="button"
                aria-label={`${activeTool.title} slide ${index + 1}`}
                className={[
                  "h-2.5 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300",
                  index === slideIndex ? "w-9 bg-slate-700" : "w-2.5 bg-slate-400/50 hover:bg-slate-500/80",
                ].join(" ")}
                onFocus={() => setAutoplayPaused(true)}
                onBlur={() => setAutoplayPaused(false)}
                onClick={() => setSlideIndex(index)}
              />
            ))}
          </div>
        </div>

        <div className="px-2 lg:pl-3">
          <div className="space-y-1.5">
            {tools.map((tool, index) => {
              const isActive = index === visibleIndex;
              return (
                <Link
                  key={tool.slug}
                  href={buildWorkspaceToolHref(locale, tool.slug)}
                  className="group relative block w-full rounded-[20px] px-4 py-4 text-left transition-all duration-200 hover:bg-white/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50"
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
                  <span
                    className={[
                      "inline-flex items-center gap-2 text-[2rem] font-semibold leading-[1.04] tracking-[-0.055em] transition-all duration-200",
                      isActive ? "text-white" : "text-zinc-600 group-hover:translate-x-1 group-hover:text-zinc-300",
                    ].join(" ")}
                  >
                    {tool.title}
                    {isActive ? <span className="text-xl text-zinc-200">+</span> : null}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
