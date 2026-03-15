import Link from "next/link";

import { FeatureExplorer } from "@/components/marketing/feature-explorer";
import { homeFeatureGuideConfig, homeHeroConfig } from "@/config/marketing";

export default function HomePage() {
  return (
    <section className="space-y-12 md:space-y-16">
      <section className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-center">
        <div className="enter-fade-up space-y-6">
          <p className="inline-flex rounded-[var(--radius-pill)] border border-[var(--line-soft)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--ink-subtle)]">
            {homeHeroConfig.badge.en} · {homeHeroConfig.badge.zh}
          </p>

          <h1 className="max-w-[780px] text-balance text-[2.7rem] font-semibold leading-[1.04] tracking-[-0.04em] text-[var(--ink-primary)] md:text-[4.45rem]">
            {homeHeroConfig.title.en}
            <span className="mt-3 block text-[0.38em] font-medium tracking-[-0.02em] text-[var(--ink-secondary)]">
              {homeHeroConfig.title.zh}
            </span>
          </h1>

          <p className="max-w-2xl text-base leading-8 text-[var(--ink-secondary)] md:text-[18px]">
            {homeHeroConfig.subtitle.en}
            <span className="mt-2 block text-sm text-[var(--ink-tertiary)] md:text-base">{homeHeroConfig.subtitle.zh}</span>
          </p>

          <div className="flex flex-wrap gap-3">
            <Link href={homeHeroConfig.primaryCta.href} className="cap-btn cap-btn-primary">
              <span>{homeHeroConfig.primaryCta.en}</span>
              <span className="text-[11px] font-medium opacity-80">{homeHeroConfig.primaryCta.zh}</span>
            </Link>
            <Link href={homeHeroConfig.secondaryCta.href} className="cap-btn cap-btn-secondary">
              <span>{homeHeroConfig.secondaryCta.en}</span>
              <span className="text-[11px] font-medium opacity-80">{homeHeroConfig.secondaryCta.zh}</span>
            </Link>
          </div>

          <p className="text-xs text-[var(--ink-subtle)] md:text-sm">
            {homeHeroConfig.trustLine.en}
            <span className="mt-1 block text-[var(--ink-tertiary)]">{homeHeroConfig.trustLine.zh}</span>
          </p>

          <ul className="grid gap-3 sm:grid-cols-3">
            {homeHeroConfig.metrics.map((metric) => (
              <li key={metric.value} className="rounded-2xl border border-[var(--line-soft)] bg-white p-4">
                <p className="text-2xl font-semibold text-[var(--ink-primary)]">{metric.value}</p>
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">{metric.label.en}</p>
                <p className="mt-1 text-[11px] text-[var(--ink-tertiary)]">{metric.label.zh}</p>
              </li>
            ))}
          </ul>
        </div>

        <aside className="cap-card enter-fade-up-delay pulse-drift relative overflow-hidden p-5">
          <div className="cap-grid-mask absolute inset-0 opacity-65" aria-hidden />
          <div className="relative space-y-4">
            <div className="rounded-2xl border border-[var(--line-soft)] bg-white p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-[var(--ink-subtle)]">Creator Timeline</p>
              <div className="mt-3 space-y-2 text-sm text-[var(--ink-secondary)]">
                <p>Prompt → Draft → Refine → Publish</p>
                <p className="text-xs text-[var(--ink-tertiary)]">提示词到发布，流程一屏完成。</p>
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--line-soft)] bg-white p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-[var(--ink-subtle)]">Live Stream Output</p>
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                `start / delta / done` events render instantly, keeping your editing loop uninterrupted.
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--line-soft)] bg-white p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-[var(--ink-subtle)]">Model: gpt-5.4</p>
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">更强推理与更稳输出，适配写作与生产场景。</p>
            </div>
          </div>
        </aside>
      </section>

      <FeatureExplorer guide={homeFeatureGuideConfig} />
    </section>
  );
}
