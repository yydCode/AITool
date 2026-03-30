import Link from "next/link";

import { v0Gallery } from "@/config/tool-media";
import { getV0SiteCopy } from "@/config/v0-content";
import { localizePath } from "@/lib/i18n";
import type { Locale } from "@/types/marketing";

import { LandingShell } from "../layout/landing-shell";
import { AlternatingStorySection, type AlternatingStoryItem } from "./alternating-story-section";

const faqPageLocaleCopy: Record<Locale, { badge: string; toolsCtaLabel: string; pricingCtaLabel: string }> = {
  en: {
    badge: "FAQ",
    toolsCtaLabel: "Open tools",
    pricingCtaLabel: "See pricing",
  },
  "zh-CN": {
    badge: "FAQ",
    toolsCtaLabel: "打开工具",
    pricingCtaLabel: "查看价格",
  },
};

const faqStoryCopy: Record<
  Locale,
  {
    eyebrow: string;
    title: string;
    description: string;
    items: AlternatingStoryItem[];
  }
> = {
  en: {
    eyebrow: "FAQ Guide",
    title: "Read answers with visual context",
    description:
      "These visual paragraphs provide quick context before detailed questions, helping users understand workflow and plan decisions faster.",
    items: [
      {
        id: "faq-story-1",
        badge: "Workflow",
        title: "Most teams follow one compact sequence",
        description:
          "Pick a tool, upload once, run, inspect result quality, and export. This is the baseline flow reflected across the product.",
        image: { src: v0Gallery[0].src, alt: v0Gallery[0].alt },
      },
      {
        id: "faq-story-2",
        badge: "Decision",
        title: "Plan choice is usually volume-driven",
        description:
          "When usage is occasional, start small. Once image throughput becomes predictable, higher tiers reduce operational friction.",
        image: { src: v0Gallery[2].src, alt: v0Gallery[2].alt },
      },
    ],
  },
  "zh-CN": {
    eyebrow: "FAQ 导读",
    title: "先看场景化段落，再看具体问答",
    description:
      "先用图文段落建立上下文，再进入详细问题，可以更快理解产品流程和价格选择逻辑。",
    items: [
      {
        id: "faq-story-1",
        badge: "流程",
        title: "多数团队遵循同一条简洁路径",
        description:
          "先选工具，再上传执行，之后重点检查结果细节并导出，这是整个平台默认的一致工作流。",
        image: { src: v0Gallery[0].src, alt: v0Gallery[0].alt },
      },
      {
        id: "faq-story-2",
        badge: "选择",
        title: "方案选择通常由任务量决定",
        description:
          "低频场景先用轻量方案，高频稳定执行后再升级，整体决策会更稳、更符合真实产能。",
        image: { src: v0Gallery[2].src, alt: v0Gallery[2].alt },
      },
    ],
  },
};

/**
 * FAQ 独立页。
 *
 * 设计说明：
 * 1. 该页面复用现有定价页 FAQ 文案，避免中英文维护两套重复内容。
 * 2. 导航层将 FAQ 作为“资源”二级入口时，必须保证点击后是稳定的独立页面，而不是锚点跳转。
 * 3. 页面保留两个主动作入口（工具页、价格页），方便用户继续主流程而不迷路。
 */
export function FaqPageView({ locale }: { locale: Locale }) {
  const siteCopy = getV0SiteCopy(locale);
  const pageCopy = faqPageLocaleCopy[locale];
  const pricingCopy = siteCopy.pricing;
  const storyCopy = faqStoryCopy[locale];

  return (
    <LandingShell locale={locale}>
      <section className="v0-section pb-10 pt-10 md:pt-14 lg:pt-18">
        <div className="mx-auto grid w-full max-w-6xl gap-6">
          <div className="rounded-[32px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-strong)] p-6 shadow-[var(--v0-shadow)] backdrop-blur-xl">
            <p className="v0-eyebrow">{pageCopy.badge}</p>
            <h1
              className="mt-4 text-pretty text-4xl font-semibold leading-[0.98] tracking-[-0.055em] text-[color:var(--v0-text)] sm:text-[3rem]"
              style={{ fontFamily: "var(--font-cal-sans), sans-serif" }}
            >
              {pricingCopy.faqTitle}
            </h1>
            <p className="mt-4 max-w-3xl text-base leading-8 text-[color:var(--v0-text-2)]">{pricingCopy.faqDescription}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={localizePath(locale, "/tools")} className="v0-btn v0-btn-primary">
                {pageCopy.toolsCtaLabel}
              </Link>
              <Link href={localizePath(locale, "/pricing")} className="v0-btn v0-btn-secondary">
                {pageCopy.pricingCtaLabel}
              </Link>
            </div>
          </div>

          <AlternatingStorySection
            eyebrow={storyCopy.eyebrow}
            title={storyCopy.title}
            description={storyCopy.description}
            items={storyCopy.items}
          />

          <div className="grid gap-4">
            {pricingCopy.faq.map((item) => (
              <article
                key={item.question}
                className="rounded-[24px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] p-5 shadow-[var(--v0-shadow)] backdrop-blur-xl"
              >
                <h2 className="text-lg font-semibold tracking-[-0.03em] text-[color:var(--v0-text)]">{item.question}</h2>
                <p className="mt-3 text-sm leading-7 text-[color:var(--v0-text-2)]">{item.answer}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </LandingShell>
  );
}
