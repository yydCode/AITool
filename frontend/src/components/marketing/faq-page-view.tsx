import { CircleHelp } from "lucide-react";

import { getV0SiteCopy, type V0FaqEntry } from "@/config/v0-content";
import type { Locale } from "@/types/marketing";

import { LandingShell } from "../layout/landing-shell";
const faqPageLocaleCopy: Record<Locale, { title: string; subtitle: string }> = {
  en: {
    title: "FAQ",
    subtitle: "The most common questions teams ask before they go live.",
  },
  "zh-CN": {
    title: "常见问题",
    subtitle: "图片工具使用过程中最常见的问题。",
  },
  fr: {
    title: "FAQ",
    subtitle: "Les questions les plus fréquentes des équipes avant la mise en production.",
  },
  es: {
    title: "Preguntas frecuentes",
    subtitle: "Las preguntas más comunes que hacen los equipos antes de salir a producción.",
  },
};

/**
 * FAQ 独立页。
 *
 * 设计说明：
 * 1. 采用“标题 + 副标题 + 纵向问答卡片”的简洁信息结构，提升扫读效率。
 * 2. 复用定价页 FAQ 文案源，避免额外维护重复问答数据。
 * 3. 卡片保持统一节奏和高对比排版，保证深色与浅色主题下都清晰可读。
 */
export interface FaqPageContentOverride {
  title?: string;
  subtitle?: string;
  items?: V0FaqEntry[];
}

export function FaqPageView({ locale, contentOverride }: { locale: Locale; contentOverride?: FaqPageContentOverride }) {
  const siteCopy = getV0SiteCopy(locale);
  const pageCopy = faqPageLocaleCopy[locale];
  const pricingCopy = siteCopy.pricing;
  const title = contentOverride?.title ?? pageCopy.title;
  const subtitle = contentOverride?.subtitle ?? pageCopy.subtitle;
  const faqItems = contentOverride?.items ?? pricingCopy.faq;

  return (
    <LandingShell locale={locale}>
      <section className="v0-section pb-14 pt-12 md:pt-16 lg:pt-20">
        <div className="mx-auto w-full max-w-6xl">
          <div className="mx-auto max-w-3xl text-center">
            <h1
              className="text-balance text-5xl font-bold tracking-[-0.055em] text-[color:var(--v0-text)] sm:text-6xl"
              style={{ fontFamily: "var(--font-cal-sans), sans-serif" }}
            >
              {title}
            </h1>
            <p className="mt-4 text-base leading-8 text-[color:var(--v0-text-2)]">{subtitle}</p>
          </div>

          <div className="mt-10 grid gap-5 md:mt-12">
            {faqItems.map((item) => (
              <article
                key={item.question}
                className="rounded-[28px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] px-5 py-5 backdrop-blur-xl sm:px-7 sm:py-6"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[color:var(--v0-border)] text-[color:var(--v0-text-3)]">
                    <CircleHelp className="h-4 w-4" />
                  </span>
                  <h2 className="text-xl font-semibold tracking-[-0.02em] text-[color:var(--v0-text)] sm:text-2xl">
                    {item.question}
                  </h2>
                </div>
                <p className="mt-4 pl-9 text-base leading-8 text-[color:var(--v0-text-2)]">{item.answer}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </LandingShell>
  );
}
