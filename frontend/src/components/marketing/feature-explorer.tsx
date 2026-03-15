"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import type { FeatureGuideConfig } from "@/types/marketing";

interface FeatureExplorerProps {
  guide: FeatureGuideConfig;
}

export function FeatureExplorer({ guide }: FeatureExplorerProps) {
  const [activeId, setActiveId] = useState(guide.cards[0]?.id ?? "");

  const activeCard = useMemo(
    () => guide.cards.find((item) => item.id === activeId) ?? guide.cards[0],
    [activeId, guide.cards],
  );

  if (!activeCard) {
    return null;
  }

  return (
    <section className="cap-card enter-fade-up space-y-8 p-6 md:p-10" aria-label={guide.heading.en}>
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-subtle)]">{guide.heading.en}</p>
        <h2 className="text-3xl font-semibold text-[var(--ink-primary)] md:text-4xl">{guide.heading.zh}</h2>
        <p className="max-w-3xl text-sm leading-7 text-[var(--ink-secondary)] md:text-base">{guide.description.en}</p>
        <p className="max-w-3xl text-sm leading-7 text-[var(--ink-tertiary)] md:text-base">{guide.description.zh}</p>
      </header>

      <div className="flex flex-wrap gap-2">
        {guide.cards.map((card) => {
          const active = card.id === activeCard.id;
          return (
            <button
              key={card.id}
              type="button"
              className={[
                "rounded-xl border px-4 py-3 text-left transition",
                active
                  ? "border-[var(--ink-primary)] bg-[var(--ink-primary)] text-white shadow-[var(--soft-shadow)]"
                  : "border-[var(--line-soft)] bg-white text-[var(--ink-secondary)] hover:-translate-y-[1px] hover:border-[var(--line-strong)]",
              ].join(" ")}
              onClick={() => setActiveId(card.id)}
            >
              <p className="text-sm font-semibold">{card.tab.en}</p>
              <p className="mt-1 text-xs opacity-80">{card.tab.zh}</p>
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <article className="space-y-5 rounded-2xl border border-[var(--line-soft)] bg-white p-6 md:p-7">
          <h3 className="text-2xl font-semibold text-[var(--ink-primary)] md:text-[2rem]">{activeCard.title.en}</h3>
          <p className="text-lg font-medium text-[var(--ink-secondary)]">{activeCard.title.zh}</p>
          <p className="text-sm leading-7 text-[var(--ink-secondary)] md:text-base">{activeCard.description.en}</p>
          <p className="text-sm leading-7 text-[var(--ink-tertiary)] md:text-base">{activeCard.description.zh}</p>

          <ul className="grid gap-3 md:grid-cols-3">
            {activeCard.highlights.map((highlight) => (
              <li key={highlight.en} className="rounded-xl border border-[var(--line-soft)] bg-[var(--surface-soft)] p-3">
                <p className="text-sm font-semibold text-[var(--ink-primary)]">{highlight.en}</p>
                <p className="mt-1 text-xs text-[var(--ink-tertiary)]">{highlight.zh}</p>
              </li>
            ))}
          </ul>

          <Link href={activeCard.cta.href} className="cap-btn cap-btn-primary inline-flex">
            <span>{activeCard.cta.en}</span>
            <span className="text-[11px] font-medium opacity-80">{activeCard.cta.zh}</span>
          </Link>
        </article>

        <aside className="relative overflow-hidden rounded-2xl border border-[var(--line-soft)] bg-[var(--surface-soft)] p-6">
          <div className="cap-grid-mask absolute inset-0 opacity-70" aria-hidden />
          <div className="relative space-y-4">
            <div className="rounded-2xl border border-[var(--line-soft)] bg-white p-4 shadow-[var(--soft-shadow)]">
              <p className="text-xs uppercase tracking-[0.14em] text-[var(--ink-subtle)]">{activeCard.tab.en}</p>
              <p className="mt-3 text-sm font-semibold text-[var(--ink-primary)]">{activeCard.title.zh}</p>
              <p className="mt-2 text-xs leading-6 text-[var(--ink-secondary)]">{activeCard.description.en}</p>
            </div>
            <div className="rounded-2xl border border-[var(--line-soft)] bg-white p-4 shadow-[var(--soft-shadow)]">
              <p className="text-xs uppercase tracking-[0.14em] text-[var(--ink-subtle)]">Workflow</p>
              <ul className="mt-3 space-y-2 text-sm text-[var(--ink-secondary)]">
                <li>1. Prompt</li>
                <li>2. Generate</li>
                <li>3. Refine</li>
                <li>4. Publish</li>
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
