import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, Eraser, ImageUp, Layers3, ScissorsSquare, Sparkles } from "lucide-react";

import { WorkbenchShell } from "@/components/layout/workbench-shell";
import { getToolLandingExperience } from "@/config/tool-landing-experience";
import { getLocaleMessages, getToolMarketingEntry } from "@/config/marketing";
import { getToolCatalogEntry } from "@/features/tools/tool-catalog";
import { getToolStageCopy, getToolStageMedia } from "@/config/tool-media";
import { getV0ToolCopy, type V0ToolCardCopy } from "@/config/v0-content";
import { localizePath } from "@/lib/i18n";
import { absoluteUrl } from "@/lib/seo";
import { buildWorkspaceToolHref } from "@/lib/workspace-routing";
import type { CmsToolLandingContentOverride } from "@/types/cms";
import type { Locale } from "@/types/marketing";

import { Reveal } from "./reveal";
import { StructuredData } from "./structured-data";

const iconMap = {
  "background-remover": ScissorsSquare,
  "image-upscaler": ImageUp,
  "magic-eraser": Eraser,
  "change-background": Layers3,
  "watermark-remover": Sparkles,
} satisfies Record<string, typeof Sparkles>;

const toolPageLocaleCopy: Record<
  Locale,
  {
    executeHint: string;
    openInWorkspaceLabel: string;
    browseAllToolsLabel: string;
    faqTitle: string;
  }
> = {
  en: {
    executeHint: "This page aligns the feature promise and the UI structure. Real execution still happens in the unified workspace.",
    openInWorkspaceLabel: "Run In Unified Workspace",
    browseAllToolsLabel: "Browse All Tools",
    faqTitle: "FAQ",
  },
  "zh-CN": {
    executeHint: "当前页面用于对齐能力说明与页面结构，真实执行仍在统一工作台完成。",
    openInWorkspaceLabel: "在统一工作台中运行",
    browseAllToolsLabel: "查看全部工具",
    faqTitle: "常见问题",
  },
  fr: {
    executeHint: "Cette page aligne la capacité et la structure UI. L’exécution réelle reste dans le workspace unifié.",
    openInWorkspaceLabel: "Exécuter dans le workspace unifié",
    browseAllToolsLabel: "Voir tous les outils",
    faqTitle: "FAQ",
  },
  es: {
    executeHint: "Esta página alinea la capacidad y la estructura UI. La ejecución real sigue en el workspace unificado.",
    openInWorkspaceLabel: "Ejecutar en workspace unificado",
    browseAllToolsLabel: "Ver todas las herramientas",
    faqTitle: "FAQ",
  },
};

function SectionHeading({
  eyebrow,
  title,
  description,
  locale,
}: {
  eyebrow: string;
  title: string;
  description: string;
  locale: Locale;
}) {
  const isChinese = locale === "zh-CN";

  return (
    <div className="space-y-4">
      <p
        className={
          isChinese
            ? "text-[11px] font-semibold tracking-[0.08em] text-zinc-500"
            : "v0-eyebrow"
        }
      >
        {eyebrow}
      </p>
      <h2
        className={
          isChinese
            ? "text-pretty text-3xl font-semibold leading-[1.12] tracking-[-0.02em] text-white sm:text-[2.45rem]"
            : "text-pretty text-3xl font-semibold leading-[0.98] tracking-[-0.05em] text-white sm:text-[2.7rem]"
        }
        style={{ fontFamily: "var(--font-cal-sans), sans-serif" }}
      >
        {title}
      </h2>
      <p className="max-w-[760px] text-base leading-8 text-zinc-400">{description}</p>
    </div>
  );
}

function StageImage({
  src,
  alt,
  className,
  imageClassName,
}: {
  src: string;
  alt: string;
  className?: string;
  imageClassName?: string;
}) {
  return (
    <div
      className={[
        "pointer-events-none relative overflow-hidden rounded-[28px] border border-zinc-800 bg-zinc-900/80 select-none",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <Image
        src={src}
        alt={alt}
        fill
        unoptimized
        sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 38vw"
        className={["object-cover", imageClassName].filter(Boolean).join(" ")}
      />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(5,7,11,0.04)_0%,rgba(5,7,11,0.18)_44%,rgba(5,7,11,0.82)_100%)]" />
    </div>
  );
}

function MetricCard({
  label,
  value,
  helper,
  locale,
}: {
  label: string;
  value: string;
  helper: string;
  locale: Locale;
}) {
  const isChinese = locale === "zh-CN";

  return (
    <div className="rounded-[24px] border border-zinc-800 bg-zinc-900/70 p-4 backdrop-blur-xl">
      <p
        className={
          isChinese
            ? "text-[11px] font-semibold tracking-[0.08em] text-zinc-500"
            : "text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500"
        }
      >
        {label}
      </p>
      <p className="mt-3 text-lg font-semibold tracking-[-0.03em] text-white">{value}</p>
      <p className="mt-2 text-sm leading-7 text-zinc-400">{helper}</p>
    </div>
  );
}

function RelatedToolCard({ locale, tool }: { locale: Locale; tool: V0ToolCardCopy }) {
  const Icon = iconMap[tool.slug] ?? Sparkles;
  const isChinese = locale === "zh-CN";

  return (
    <Link
      href={localizePath(locale, `/tools/${tool.slug}`)}
      className="group rounded-[24px] border border-zinc-800 bg-zinc-900/72 p-4 transition-all duration-300 hover:-translate-y-1 hover:border-zinc-700"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p
            className={
              isChinese
                ? "text-[11px] font-semibold tracking-[0.08em] text-zinc-500"
                : "text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500"
            }
          >
            {tool.eyebrow}
          </p>
          <h3 className="mt-3 text-lg font-semibold tracking-[-0.03em] text-white">{tool.title}</h3>
        </div>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-zinc-700 bg-zinc-900 text-white">
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 text-sm leading-7 text-zinc-400">{tool.description}</p>
      <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-white/80 transition-transform group-hover:translate-x-1">
        <span>{tool.ctaLabel}</span>
        <ArrowRight className="h-4 w-4" />
      </div>
    </Link>
  );
}

export function ToolLandingPageView({
  locale,
  slug,
  contentOverride,
}: {
  locale: Locale;
  slug: string;
  contentOverride?: CmsToolLandingContentOverride;
}) {
  const seoMessages = getLocaleMessages(locale);
  const marketingEntry = getToolMarketingEntry(locale, slug);
  const toolCopy = getV0ToolCopy(locale, slug);
  const experience = getToolLandingExperience(locale, slug);

  if (!marketingEntry || !toolCopy || !experience) {
    notFound();
  }

  const localeCopy = toolPageLocaleCopy[locale];
  const isChinese = locale === "zh-CN";
  const toolTitle = contentOverride?.title ?? toolCopy.title;
  const toolEyebrow = contentOverride?.eyebrow ?? toolCopy.eyebrow;
  const toolFaq = contentOverride?.faq ?? toolCopy.faq;
  const executeHint = contentOverride?.executeHint ?? localeCopy.executeHint;
  const stageMedia = getToolStageMedia(slug);
  const stageCopy = getToolStageCopy(locale, slug);
  const catalogEntry = getToolCatalogEntry(locale, slug);
  const Icon = iconMap[slug as keyof typeof iconMap] ?? Sparkles;
  const relatedTools = marketingEntry.relatedTools.slugs
    .map((relatedSlug) => getV0ToolCopy(locale, relatedSlug))
    .filter((item): item is V0ToolCardCopy => Boolean(item));

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: marketingEntry.hero.title,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      description: marketingEntry.seo.description,
      inLanguage: seoMessages.htmlLang,
      url: absoluteUrl(localizePath(locale, marketingEntry.seo.path)),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: seoMessages.common.toolsBreadcrumb,
          item: absoluteUrl(localizePath(locale, "/tools")),
        },
        {
          "@type": "ListItem",
          position: 2,
          name: marketingEntry.breadcrumbLabel,
          item: absoluteUrl(localizePath(locale, marketingEntry.seo.path)),
        },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: toolFaq.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    },
  ];

  return (
    <WorkbenchShell locale={locale}>
      <StructuredData data={structuredData} />

      <section className="v0-section pb-6 pt-8 md:pt-10">
        <div className="v0-shell grid gap-6 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:items-start">
          <Reveal eager className="rounded-[32px] border border-zinc-800 bg-zinc-900/72 p-6 shadow-[0_36px_100px_-64px_rgba(0,0,0,0.8)] backdrop-blur-2xl sm:p-7 lg:p-8">
            <div
              className={
                isChinese
                  ? "flex flex-wrap items-center gap-3 text-[11px] font-semibold tracking-[0.08em] text-zinc-500"
                  : "flex flex-wrap items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500"
              }
            >
              <Link href={localizePath(locale, "/tools")} className="transition-colors hover:text-zinc-300">
                {seoMessages.common.toolsBreadcrumb}
              </Link>
              <span>/</span>
              <span className="text-zinc-300">{toolTitle}</span>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <span
                className={
                  isChinese
                    ? "inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-zinc-900 px-4 py-2 text-[11px] font-semibold tracking-[0.08em] text-zinc-200"
                    : "inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-zinc-900 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-200"
                }
              >
                <Icon className="h-4 w-4" />
                {toolEyebrow}
              </span>
              <span
                className={
                  isChinese
                    ? "rounded-full border border-zinc-800 bg-white/[0.03] px-4 py-2 text-[11px] font-semibold tracking-[0.08em] text-zinc-400"
                    : "rounded-full border border-zinc-800 bg-white/[0.03] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400"
                }
              >
                {experience.providerLabel}
              </span>
            </div>

            <h1
              className={
                isChinese
                  ? "mt-6 text-pretty text-[2.3rem] font-semibold leading-[1.06] tracking-[-0.02em] text-white sm:text-[3.05rem]"
                  : "mt-6 text-pretty text-[2.5rem] font-semibold leading-[0.9] tracking-[-0.07em] text-white sm:text-[3.4rem]"
              }
              style={{ fontFamily: "var(--font-cal-sans), sans-serif" }}
            >
              {toolTitle}
            </h1>
            <p className="mt-5 max-w-3xl text-lg leading-8 text-zinc-200">{toolCopy.description}</p>
            <p className="mt-4 max-w-3xl text-base leading-8 text-zinc-400">{experience.heroSummary}</p>

            <div className="mt-6 flex flex-wrap gap-2.5">
              {experience.heroTags.map((tag) => (
                <span key={tag} className="rounded-full border border-zinc-800 bg-zinc-900 px-4 py-2 text-sm font-semibold text-zinc-300">
                  {tag}
                </span>
              ))}
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                data-testid="tool-to-workspace-cta"
                href={buildWorkspaceToolHref(locale, slug)}
                className="v0-btn v0-btn-primary v0-shimmer"
              >
                {localeCopy.openInWorkspaceLabel}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href={localizePath(locale, "/tools")} className="v0-btn v0-btn-secondary">
                {localeCopy.browseAllToolsLabel}
              </Link>
            </div>

            <div className="mt-7 rounded-[24px] border border-zinc-800 bg-black/20 px-4 py-4 text-sm leading-7 text-zinc-400">
              <span className="font-semibold text-zinc-200">{experience.providerDescription}</span>
              <span className="mx-2 text-zinc-600">/</span>
              <span>{executeHint}</span>
            </div>
          </Reveal>

          <Reveal className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
              <StageImage src={stageMedia.secondary.src} alt={stageMedia.secondary.alt} className="aspect-[0.92/1.1] min-h-[250px]" imageClassName="scale-[1.06]" />
              <div className="relative overflow-hidden rounded-[32px] border border-zinc-800 bg-zinc-900/80 p-4 shadow-[0_30px_90px_-58px_rgba(0,0,0,0.75)]">
                <StageImage src={stageMedia.primary.src} alt={stageMedia.primary.alt} className="aspect-[1.12/0.94] min-h-[280px]" imageClassName="scale-[1.03]" />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 p-6">
                  <div className="rounded-[24px] border border-white/10 bg-black/42 p-4 backdrop-blur-md">
                    <p
                      className={
                        isChinese
                          ? "text-[11px] font-semibold tracking-[0.08em] text-zinc-400"
                          : "text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400"
                      }
                    >
                      {stageCopy.overlayLabel}
                    </p>
                    <h2 className="mt-3 text-xl font-semibold tracking-[-0.04em] text-white">{experience.blueprint.title}</h2>
                    <p className="mt-2 text-sm leading-7 text-zinc-300">{stageCopy.status}</p>
                  </div>
                </div>
              </div>
            </div>

            <div data-testid="tool-layout-zones" className="rounded-[32px] border border-zinc-800 bg-zinc-900/72 p-5 backdrop-blur-xl sm:p-6">
              <SectionHeading
                eyebrow={experience.blueprint.eyebrow}
                title={experience.blueprint.title}
                description={experience.blueprint.description}
                locale={locale}
              />
              <div className="mt-6 grid gap-3" data-testid="tool-capability-grid">
                {experience.blueprint.zones.map((zone, index) => (
                  <div key={zone.title} className="grid gap-4 rounded-[22px] border border-zinc-800 bg-black/18 p-4 sm:grid-cols-[56px_minmax(0,1fr)] sm:items-start">
                    <div className="grid h-14 w-14 place-items-center rounded-2xl border border-zinc-700 bg-zinc-900 text-lg font-semibold tracking-[-0.03em] text-white">
                      {String(index + 1).padStart(2, "0")}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold tracking-[-0.03em] text-white">{zone.title}</h3>
                      <p className="mt-2 text-sm leading-7 text-zinc-400">{zone.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="v0-section py-6">
        <div className="v0-shell grid gap-4 lg:grid-cols-3">
          {experience.metrics.map((metric) => (
            <Reveal key={metric.label}>
              <MetricCard label={metric.label} value={metric.value} helper={metric.helper} locale={locale} />
            </Reveal>
          ))}
          {catalogEntry ? (
            <Reveal key={`${slug}-credits`}>
              <MetricCard
                label={locale === "zh-CN" ? "价格提示" : "Credits"}
                value={catalogEntry.creditSummary}
                helper={catalogEntry.bestFor}
                locale={locale}
              />
            </Reveal>
          ) : null}
        </div>
      </section>

      <section className="v0-section py-6">
        <div className="v0-shell grid gap-6 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)]">
          <Reveal className="rounded-[32px] border border-zinc-800 bg-zinc-900/72 p-6 backdrop-blur-xl sm:p-7">
            <SectionHeading
              eyebrow={experience.support.eyebrow}
              title={experience.support.title}
              description={experience.support.description}
              locale={locale}
            />
            <div className="mt-6 space-y-3">
              {experience.support.bullets.map((bullet) => (
                <div key={bullet} className="flex items-start gap-3 rounded-[20px] border border-zinc-800 bg-black/18 px-4 py-4">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-zinc-200" />
                  <p className="text-sm leading-7 text-zinc-400">{bullet}</p>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal className="rounded-[32px] border border-zinc-800 bg-zinc-900/72 p-6 backdrop-blur-xl sm:p-7">
            <SectionHeading
              eyebrow={experience.layout.eyebrow}
              title={experience.layout.title}
              description={experience.layout.description}
              locale={locale}
            />
            <div className="mt-6 grid gap-3">
              {experience.layout.items.map((item) => (
                <article key={item.title} className="rounded-[22px] border border-zinc-800 bg-black/18 p-4">
                  <h3 className="text-lg font-semibold tracking-[-0.03em] text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-zinc-400">{item.description}</p>
                </article>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="v0-section py-6">
        <div className="v0-shell grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <Reveal className="rounded-[32px] border border-zinc-800 bg-zinc-900/72 p-6 backdrop-blur-xl sm:p-7">
            <SectionHeading
              eyebrow={experience.workflow.eyebrow}
              title={experience.workflow.title}
              description={experience.workflow.description}
              locale={locale}
            />
            <div className="mt-6 space-y-4">
              {experience.workflow.steps.map((step, index) => (
                <div key={step.title} className="grid gap-4 rounded-[22px] border border-zinc-800 bg-black/18 p-4 sm:grid-cols-[44px_minmax(0,1fr)]">
                  <div className="grid h-11 w-11 place-items-center rounded-2xl border border-zinc-700 bg-zinc-900 text-sm font-semibold text-white">
                    {index + 1}
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold tracking-[-0.03em] text-white">{step.title}</h3>
                    <p className="mt-2 text-sm leading-7 text-zinc-400">{step.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal className="rounded-[32px] border border-zinc-800 bg-zinc-900/72 p-6 backdrop-blur-xl sm:p-7">
            <SectionHeading
              eyebrow={experience.checklist.eyebrow}
              title={experience.checklist.title}
              description={experience.checklist.description}
              locale={locale}
            />
            <div className="mt-6 space-y-3">
              {experience.checklist.items.map((item) => (
                <div key={item} className="flex items-start gap-3 rounded-[20px] border border-zinc-800 bg-black/18 px-4 py-4">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-zinc-200" />
                  <p className="text-sm leading-7 text-zinc-400">{item}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="v0-section py-6">
        <div className="v0-shell grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <Reveal className="rounded-[32px] border border-zinc-800 bg-zinc-900/72 p-6 backdrop-blur-xl sm:p-7">
            <SectionHeading
              eyebrow={localeCopy.faqTitle}
              title={marketingEntry.faq.title}
              description={marketingEntry.faq.description}
              locale={locale}
            />
            <div className="mt-6 grid gap-3">
              {toolFaq.map((item) => (
                <article key={item.question} className="rounded-[22px] border border-zinc-800 bg-black/18 p-4">
                  <h3 className="text-lg font-semibold tracking-[-0.03em] text-white">{item.question}</h3>
                  <p className="mt-2 text-sm leading-7 text-zinc-400">{item.answer}</p>
                </article>
              ))}
            </div>
          </Reveal>

          <Reveal className="rounded-[32px] border border-zinc-800 bg-zinc-900/72 p-6 backdrop-blur-xl sm:p-7">
            <SectionHeading
              eyebrow={marketingEntry.relatedTools.eyebrow}
              title={marketingEntry.relatedTools.title}
              description={marketingEntry.relatedTools.description}
              locale={locale}
            />
            <div className="mt-6 grid gap-3">
              {relatedTools.map((tool) => (
                <RelatedToolCard key={tool.slug} locale={locale} tool={tool} />
              ))}
            </div>
          </Reveal>
        </div>
      </section>
    </WorkbenchShell>
  );
}
