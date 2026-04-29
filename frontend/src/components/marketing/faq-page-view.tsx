import { CircleHelp } from "lucide-react";
import Link from "next/link";

import { getV0SiteCopy, type V0FaqEntry } from "@/config/v0-content";
import { localizePath } from "@/lib/i18n";
import type { Locale } from "@/types/marketing";

import { StudioMarketingShell } from "./studio-marketing-shell";

const faqPageLocaleCopy: Record<
  Locale,
  { badge: string; title: string; subtitle: string; blogsCta: string; workspaceCta: string }
> = {
  en: {
    badge: "Resources / FAQ",
    title: "FAQ",
    subtitle: "The most common questions teams ask before they go live.",
    blogsCta: "View blogs",
    workspaceCta: "Open workspace",
  },
  "zh-CN": {
    badge: "资源 / FAQ",
    title: "常见问题",
    subtitle: "图片工具使用过程中最常见的问题。",
    blogsCta: "查看 Blogs",
    workspaceCta: "打开工作台",
  },
  fr: {
    badge: "Ressources / FAQ",
    title: "FAQ",
    subtitle: "Les questions les plus fréquentes des équipes avant la mise en production.",
    blogsCta: "Voir les blogs",
    workspaceCta: "Ouvrir le workspace",
  },
  es: {
    badge: "Recursos / FAQ",
    title: "Preguntas frecuentes",
    subtitle: "Las preguntas más comunes que hacen los equipos antes de salir a producción.",
    blogsCta: "Ver blogs",
    workspaceCta: "Abrir workspace",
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

export async function FaqPageView({ locale, contentOverride }: { locale: Locale; contentOverride?: FaqPageContentOverride }) {
  const siteCopy = getV0SiteCopy(locale);
  const pageCopy = faqPageLocaleCopy[locale];
  const pricingCopy = siteCopy.pricing;
  const title = contentOverride?.title ?? pageCopy.title;
  const subtitle = contentOverride?.subtitle ?? pageCopy.subtitle;
  const faqItems = contentOverride?.items ?? pricingCopy.faq;

  return (
    <StudioMarketingShell locale={locale} activeItem="resources">
      <section className="v0-section pb-12 pt-8 md:pt-10">
        <div className="v0-shell grid gap-6">
          <div className="studio-home-panel rounded-[30px] p-6 md:p-8">
            <p className="v0-eyebrow">{pageCopy.badge}</p>
            <h1 className="mt-4 text-pretty text-[clamp(2.35rem,4.7vw,4rem)] font-semibold tracking-[-0.06em] text-[color:var(--v0-text)]">
              {title}
            </h1>
            <p className="mt-4 max-w-3xl text-base leading-8 text-[color:var(--v0-text-2)]">{subtitle}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={localizePath(locale, "/blogs")}
                className="inline-flex h-11 items-center justify-center rounded-2xl border border-[color:var(--v0-border)] bg-white px-5 text-sm font-medium text-[color:var(--v0-text)] transition hover:border-[color:var(--v0-border-strong)] hover:bg-[rgba(255,255,255,0.88)]"
              >
                {pageCopy.blogsCta}
              </Link>
              <Link href={localizePath(locale, "/workspace")} className="studio-home-dark-button justify-center px-5">
                {pageCopy.workspaceCta}
              </Link>
            </div>
          </div>

          <div className="grid gap-4">
            {faqItems.map((item, index) => (
              <article
                key={item.question}
                className="studio-home-panel rounded-[26px] px-5 py-5 sm:px-7 sm:py-6"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[color:var(--v0-border)] bg-white text-[10px] font-semibold text-[color:var(--v0-text-3)]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[color:var(--v0-border)] bg-white text-[color:var(--v0-text-3)]">
                    <CircleHelp className="h-4 w-4" />
                  </span>
                  <h2 className="text-xl font-semibold tracking-[-0.02em] text-[color:var(--v0-text)] sm:text-2xl">
                    {item.question}
                  </h2>
                </div>
                <p className="mt-4 pl-16 text-base leading-8 text-[color:var(--v0-text-2)]">{item.answer}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </StudioMarketingShell>
  );
}
