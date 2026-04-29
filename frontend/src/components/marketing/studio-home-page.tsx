import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CircleCheck,
  Clock3,
  Eraser,
  GitBranch,
  ImageUp,
  Layers3,
  Package2,
  ScissorsSquare,
  Sparkles,
} from "lucide-react";

import { getV0ToolCopy } from "@/config/v0-content";
import { localizePath } from "@/lib/i18n";
import { PUBLIC_IMAGE_TOOL_SLUGS } from "@/lib/public-tools";
import { buildWorkspaceToolHref } from "@/lib/workspace-routing";
import type { CmsHomeContentOverride } from "@/types/cms";
import type { Locale } from "@/types/marketing";

import { StudioMarketingNav } from "./studio-marketing-nav";

const studioIconMap = {
  "background-remover": ScissorsSquare,
  "image-upscaler": ImageUp,
  "magic-eraser": Eraser,
  "change-background": Layers3,
  "watermark-remover": Sparkles,
} as const;

const studioThumbs = [
  { src: "/workspace-demo/bag-thumb.png", alt: "Bag detail preview" },
  { src: "/workspace-demo/vase-thumb.png", alt: "Vase reference preview" },
  { src: "/workspace-demo/fabric-thumb.png", alt: "Fabric texture preview" },
  { src: "/workspace-demo/zipper-thumb.png", alt: "Zipper material preview" },
  { src: "/workspace-demo/stone-thumb.png", alt: "Stone surface preview" },
] as const;

type StudioHomeCopy = {
  nav: {
    home: string;
    tools: string;
    solutions: string;
    cases: string;
    pricing: string;
    resources: string;
    login: string;
    start: string;
  };
  hero: {
    badge: string;
    title: string;
    description: string;
    primaryCta: string;
    secondaryCta: string;
    trustPoints: string[];
    previewTitle: string;
    beforeLabel: string;
    afterLabel: string;
  };
  valueCards: Array<{
    title: string;
    description: string;
    cta: string;
  }>;
  cases: {
    eyebrow: string;
    title: string;
    description: string;
    rows: Array<{
      title: string;
      description: string;
      tags: string[];
      beforeLabel: string;
      afterLabel: string;
      beforeImage: string;
      afterImage: string;
      beforeContain?: boolean;
      afterContain?: boolean;
      afterSurface?: "plain" | "warm";
    }>;
  };
  workflow: {
    eyebrow: string;
    title: string;
    description: string;
    steps: string[];
  };
  tools: {
    eyebrow: string;
    title: string;
    description: string;
  };
  final: {
    title: string;
    description: string;
    primaryCta: string;
    secondaryCta: string;
  };
  footer: {
    tagline: string;
    product: string;
    resources: string;
    company: string;
    subscribe: string;
    subscribeDescription: string;
    subscribePlaceholder: string;
    copyright: string;
  };
};

const studioHomeCopyByLocale: Record<string, StudioHomeCopy> = {
  en: {
    nav: {
      home: "Home",
      tools: "Tools",
      solutions: "Solutions",
      cases: "Cases",
      pricing: "Pricing",
      resources: "Resources",
      login: "Log in",
      start: "Start now",
    },
    hero: {
      badge: "A cleaner studio workflow for image teams",
      title: "Cleaner images, steadier delivery",
      description:
        "Built for product teams that need cutouts, cleanup, upscale, background changes, and consistent exports in one restrained workspace.",
      primaryCta: "Open workspace",
      secondaryCta: "See solutions",
      trustPoints: ["Faster delivery", "More stable quality", "Lower rework risk"],
      previewTitle: "Result preview",
      beforeLabel: "Before",
      afterLabel: "After",
    },
    valueCards: [
      {
        title: "Faster delivery output",
        description: "Batch-ready structure keeps upload, review, and export on the same path without a heavy editor.",
        cta: "Learn more",
      },
      {
        title: "One unified workflow",
        description: "Cleanup, upscale, masking, and scene changes stay in the same workspace, so teams move with less context switching.",
        cta: "Learn more",
      },
      {
        title: "Editable, reusable results",
        description: "Outputs stay easy to compare, download, and reuse across listing pages, campaign assets, and internal handoff.",
        cta: "Learn more",
      },
    ],
    cases: {
      eyebrow: "Proof in use",
      title: "Real cases that explain the result",
      description: "Use short, credible comparisons to show what the workspace improves before users enter a task.",
      rows: [
        {
          title: "Product master image cleanup",
          description: "Remove noisy surroundings and keep the subject ready for storefront, catalog, and paid media output.",
          tags: ["Catalog", "Ecommerce", "Launch assets"],
          beforeLabel: "Before",
          afterLabel: "After",
          beforeImage: "/workspace-demo/canvas-product.png",
          afterImage: "/workspace-demo/bag-thumb.png",
          afterContain: true,
          afterSurface: "plain",
        },
        {
          title: "Material and scene polish",
          description: "Align tone, surface quality, and scene cleanliness so the image feels premium without overdesign.",
          tags: ["Lifestyle", "Materials", "Brand consistency"],
          beforeLabel: "Before",
          afterLabel: "After",
          beforeImage: "/workspace-demo/stone-thumb.png",
          afterImage: "/workspace-demo/vase-thumb.png",
          beforeContain: true,
          afterContain: true,
          afterSurface: "warm",
        },
        {
          title: "Multi-shot detail refinement",
          description: "Keep detail previews and export assets on the same rail when you need repeatable production passes.",
          tags: ["Detail views", "Batch runs", "Asset handoff"],
          beforeLabel: "Before",
          afterLabel: "After",
          beforeImage: "/workspace-demo/fabric-thumb.png",
          afterImage: "/workspace-demo/zipper-thumb.png",
          beforeContain: true,
          afterContain: true,
          afterSurface: "plain",
        },
      ],
    },
    workflow: {
      eyebrow: "Workspace flow",
      title: "One workspace, one complete processing path",
      description: "Upload, process, compare, and export in a tighter sequence so the tool stays useful for real production.",
      steps: ["Upload source", "Choose tool mode", "Run the pass", "Review and adjust", "Export result"],
    },
    tools: {
      eyebrow: "Tool set",
      title: "Focused tools for core image work",
      description: "Five public tools cover the core tasks without turning the homepage into a generic AI marketplace.",
    },
    final: {
      title: "Start a cleaner image workflow",
      description: "Open the workspace when you need a result, not a pile of feature explanation.",
      primaryCta: "Open workspace",
      secondaryCta: "Contact sales",
    },
    footer: {
      tagline: "A focused image workspace for teams that care about cleaner delivery and steadier visual quality.",
      product: "Product",
      resources: "Resources",
      company: "Company",
      subscribe: "Stay updated",
      subscribeDescription: "Product updates and workflow notes for image teams.",
      subscribePlaceholder: "Enter work email",
      copyright: "© 2026 AITOOL Studio. All rights reserved.",
    },
  },
  "zh-CN": {
    nav: {
      home: "首页",
      tools: "工具",
      solutions: "解决方案",
      cases: "案例",
      pricing: "价格",
      resources: "资源中心",
      login: "登录",
      start: "开始使用",
    },
    hero: {
      badge: "专为电商与品牌打造的图像工作流",
      title: "更干净的图片，\n更稳定的工作流",
      description: "从批量处理到精细编辑，覆盖电商全链路场景，让图像处理更高效、一致、更可控。",
      primaryCta: "打开工作台",
      secondaryCta: "查看解决方案",
      trustPoints: ["更高效的交付", "更统一的品质", "更低的成本与风险"],
      previewTitle: "效果预览",
      beforeLabel: "处理前",
      afterLabel: "处理后",
    },
    valueCards: [
      {
        title: "更快的交付结果",
        description: "批量处理与模板能力结合，大幅提升出图效率，缩短交付周期。",
        cta: "了解更多",
      },
      {
        title: "统一的工作流程",
        description: "上传、处理、对比、下载一体化，团队协作与版本管理更清晰。",
        cta: "了解更多",
      },
      {
        title: "结果可编辑可复用",
        description: "输出可二次编辑的工单文件，支持模板复用与多次复现。",
        cta: "了解更多",
      },
    ],
    cases: {
      eyebrow: "真实案例",
      title: "真实案例，效果看得见",
      description: "来自不同场景的图像处理应用与效果对比，先把结果讲清楚，再让用户进入真实任务。",
      rows: [
        {
          title: "商品主图优化",
          description: "去除杂乱布景后，主体更聚焦，导出即可用于商品页、广告素材与品牌图库。",
          tags: ["电商", "主图", "详情页"],
          beforeLabel: "处理前",
          afterLabel: "处理后",
          beforeImage: "/workspace-demo/canvas-product.png",
          afterImage: "/workspace-demo/bag-thumb.png",
          afterContain: true,
          afterSurface: "plain",
        },
        {
          title: "场景质感净化",
          description: "统一材质、光线与背景关系，让画面更克制、更整洁，也更适合品牌表达。",
          tags: ["品牌表达", "产品氛围", "空间展示"],
          beforeLabel: "处理前",
          afterLabel: "处理后",
          beforeImage: "/workspace-demo/stone-thumb.png",
          afterImage: "/workspace-demo/vase-thumb.png",
          beforeContain: true,
          afterContain: true,
          afterSurface: "warm",
        },
        {
          title: "多图批量处理",
          description: "细节统一、色调一致与规格收口，都可以在同一工作流里稳定复用。",
          tags: ["批量作业", "商品组件", "细节图组"],
          beforeLabel: "处理前",
          afterLabel: "处理后",
          beforeImage: "/workspace-demo/fabric-thumb.png",
          afterImage: "/workspace-demo/zipper-thumb.png",
          beforeContain: true,
          afterContain: true,
          afterSurface: "plain",
        },
      ],
    },
    workflow: {
      eyebrow: "统一工作台",
      title: "统一的工作台，完整的处理流程",
      description: "从上传到下载，所有步骤在同一空间完成，清晰、可控、可追溯。",
      steps: ["上传素材", "选定工具", "执行处理", "对比与调整", "下载交付"],
    },
    tools: {
      eyebrow: "专业工具",
      title: "专业工具，覆盖核心需求",
      description: "五个公开工具覆盖主流图片任务，不把首页做成杂乱的 AI 功能集市。",
    },
    final: {
      title: "开始体验更干净的图像工作流",
      description: "注册即可免费体验全部功能，开启高效、稳定、可复用的图像处理体验。",
      primaryCta: "打开工作台",
      secondaryCta: "联系咨询",
    },
    footer: {
      tagline: "专注图像处理的工具平台，用更克制的产品表达承接真实生产任务。",
      product: "产品",
      resources: "资源",
      company: "关于我们",
      subscribe: "订阅更新",
      subscribeDescription: "获取产品动态与行业洞察。",
      subscribePlaceholder: "输入邮箱地址",
      copyright: "© 2026 AITOOL Studio. 保留所有权利。",
    },
  },
};

function getStudioHomeCopy(locale: Locale): StudioHomeCopy {
  return studioHomeCopyByLocale[locale] ?? studioHomeCopyByLocale.en;
}

function resolveToolItems(locale: Locale) {
  return PUBLIC_IMAGE_TOOL_SLUGS.flatMap((slug) => {
    const tool = getV0ToolCopy(locale, slug);
    if (!tool) {
      return [];
    }
    return [
      {
        slug,
        title: tool.title,
        description: tool.description,
        href: buildWorkspaceToolHref(locale, slug),
        Icon: studioIconMap[slug],
      },
    ];
  });
}

function StudioBrand() {
  return (
    <div className="min-w-0">
      <p className="text-[1.75rem] font-semibold tracking-[-0.045em] text-[color:var(--v0-text)]">AITOOL Studio</p>
    </div>
  );
}

function StudioHeroPreview({ locale }: { locale: Locale }) {
  const copy = getStudioHomeCopy(locale);

  return (
    <div className="studio-home-panel rounded-[34px] p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold tracking-[-0.02em] text-[color:var(--v0-text)]">{copy.hero.previewTitle}</p>
      </div>

      <div className="mt-5 rounded-[28px] border border-[color:var(--v0-border)] bg-[rgba(255,255,255,0.72)] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] sm:p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-stretch">
          <div className="relative min-h-[280px] overflow-hidden rounded-[24px] border border-[color:var(--v0-border)] bg-[#dde7f6]">
            <div className="absolute left-3 top-3 z-10 rounded-full bg-white/92 px-3 py-1 text-xs font-medium text-[color:var(--v0-text-2)] shadow-sm">
              {copy.hero.beforeLabel}
            </div>
            <Image src="/workspace-demo/canvas-product.png" alt="Before result preview" fill unoptimized priority className="object-cover" />
          </div>

          <div className="relative hidden items-center justify-center md:flex">
            <span className="grid h-9 w-9 place-items-center rounded-full border border-[color:var(--v0-border)] bg-white text-sm font-medium text-[color:var(--v0-text-2)] shadow-[0_10px_24px_-20px_rgba(48,72,112,0.28)]">
              |
            </span>
          </div>

          <div className="relative min-h-[280px] overflow-hidden rounded-[24px] border border-[color:var(--v0-border)] bg-white">
            <div className="absolute left-3 top-3 z-10 rounded-full bg-[rgba(244,248,255,0.92)] px-3 py-1 text-xs font-medium text-[color:var(--v0-text-2)] shadow-sm">
              {copy.hero.afterLabel}
            </div>
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(200,219,255,0.18),transparent_42%)]" />
            <div className="relative flex h-full items-center justify-center p-8">
              <Image
                src="/workspace-demo/bag-thumb.png"
                alt="After result preview"
                width={420}
                height={420}
                unoptimized
                className="h-auto w-full max-w-[280px] object-contain drop-shadow-[0_24px_40px_rgba(83,109,150,0.16)]"
              />
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2.5">
          {studioThumbs.map((item) => (
            <div key={item.src} className="relative h-14 w-14 overflow-hidden rounded-2xl border border-[color:var(--v0-border)] bg-white shadow-[0_8px_20px_-18px_rgba(48,72,112,0.24)] sm:h-16 sm:w-16">
              <Image src={item.src} alt={item.alt} fill unoptimized className="object-cover" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StudioCompareMedia({
  label,
  src,
  contain = false,
  surface = "warm",
}: {
  label: string;
  src: string;
  contain?: boolean;
  surface?: "plain" | "warm";
}) {
  return (
    <div
      className={[
        "relative min-h-[190px] overflow-hidden rounded-[22px] border border-[color:var(--v0-border)]",
        surface === "plain" ? "bg-white" : "bg-[linear-gradient(180deg,#e7effd_0%,#f2f7ff_100%)]",
      ].join(" ")}
    >
      <div className="absolute left-3 top-3 z-10 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-[color:var(--v0-text-2)] shadow-sm">
        {label}
      </div>
      <div className="relative flex h-full items-center justify-center p-6">
        <Image
          src={src}
          alt={label}
          width={560}
          height={360}
          unoptimized
          className={[
            contain ? "h-full w-full object-contain" : "h-full w-full object-cover",
            "max-h-[250px]",
          ].join(" ")}
        />
      </div>
    </div>
  );
}

function resolveOverrideLabel(value: string | undefined, fallback: string): string {
  const normalized = value?.trim();
  return normalized || fallback;
}

export function StudioHomePage({ locale, contentOverride }: { locale: Locale; contentOverride?: CmsHomeContentOverride }) {
  const copy = getStudioHomeCopy(locale);
  const toolItems = resolveToolItems(locale);
  const heroTitle = resolveOverrideLabel(contentOverride?.title, copy.hero.title);
  const heroDescription = resolveOverrideLabel(contentOverride?.description, copy.hero.description);
  const heroBadge = resolveOverrideLabel(contentOverride?.badge, copy.hero.badge);
  const heroPrimaryCta = resolveOverrideLabel(contentOverride?.primaryCta?.label, copy.hero.primaryCta);
  const heroSecondaryCta = resolveOverrideLabel(contentOverride?.secondaryCta?.label, copy.hero.secondaryCta);
  const finalTitle = resolveOverrideLabel(contentOverride?.finalTitle, copy.final.title);
  const finalDescription = resolveOverrideLabel(contentOverride?.finalDescription, copy.final.description);

  return (
    <div className="studio-home-shell">
      <StudioMarketingNav locale={locale} activeItem="home" />

      <main>
        <section className="v0-section pb-10 pt-6 md:pb-16 md:pt-10">
          <div className="v0-shell">
            <div className="grid gap-12 lg:grid-cols-[minmax(0,1.06fr)_minmax(0,1fr)] lg:items-center">
              <div className="space-y-7">
                <div className="inline-flex items-center rounded-full border border-[color:var(--v0-border)] bg-white/75 px-4 py-2 text-sm font-medium text-[color:var(--v0-text-2)] shadow-[0_8px_22px_-18px_rgba(48,72,112,0.14)]">
                  {heroBadge}
                </div>

                <div className="space-y-5">
                  <h1
                    className="max-w-[15ch] whitespace-pre-line text-[clamp(3.1rem,6.4vw,5.4rem)] font-semibold leading-[0.95] tracking-[-0.07em] text-[color:var(--v0-text)]"
                    style={{ fontFamily: "var(--font-display), var(--font-body), sans-serif" }}
                  >
                    {heroTitle}
                  </h1>
                  <p className="max-w-[34rem] text-lg leading-8 text-[color:var(--v0-text-2)]">{heroDescription}</p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <Link href={localizePath(locale, "/workspace")} className="studio-home-dark-button justify-center sm:min-w-[176px]">
                    {heroPrimaryCta}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href={localizePath(locale, "/#workflow")}
                    className="inline-flex h-12 items-center justify-center rounded-2xl border border-[color:var(--v0-border)] bg-white px-6 text-sm font-medium text-[color:var(--v0-text)] transition hover:border-[color:var(--v0-border-strong)] hover:bg-[rgba(255,255,255,0.88)] sm:min-w-[176px]"
                  >
                    {heroSecondaryCta}
                  </Link>
                </div>

                <div className="flex flex-wrap gap-x-7 gap-y-3">
                  {copy.hero.trustPoints.map((point) => (
                    <div key={point} className="inline-flex items-center gap-2.5 text-sm text-[color:var(--v0-text-2)]">
                      <CircleCheck className="h-4 w-4 text-[color:var(--v0-text-3)]" />
                      <span>{point}</span>
                    </div>
                  ))}
                </div>
              </div>

              <StudioHeroPreview locale={locale} />
            </div>
          </div>
        </section>

        <section id="value" className="v0-section pt-0">
          <div className="v0-shell grid gap-5 lg:grid-cols-3">
            {copy.valueCards.map((card, index) => {
              const Icon = [Clock3, GitBranch, Package2][index] ?? Clock3;
              return (
                <article key={card.title} className="studio-home-panel rounded-[28px] p-7">
                  <div className="grid h-12 w-12 place-items-center rounded-full border border-[color:var(--v0-border)] bg-white text-[color:var(--v0-text)] shadow-[0_10px_20px_-18px_rgba(48,72,112,0.22)]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-9 text-[1.85rem] font-semibold tracking-[-0.05em] text-[color:var(--v0-text)]">{card.title}</h2>
                  <p className="mt-4 max-w-[28rem] text-base leading-7 text-[color:var(--v0-text-2)]">{card.description}</p>
                  <Link href={localizePath(locale, "/#workflow")} className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-[color:var(--v0-text)] transition hover:text-[color:var(--v0-text-2)]">
                    {card.cta}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </article>
              );
            })}
          </div>
        </section>

        <section id="cases" className="v0-section pt-4">
          <div className="v0-shell space-y-7">
            <div className="mx-auto max-w-3xl text-center">
              <p className="v0-eyebrow">{copy.cases.eyebrow}</p>
              <h2 className="mt-4 text-[clamp(2.2rem,4vw,3.35rem)] font-semibold tracking-[-0.06em] text-[color:var(--v0-text)]">
                {copy.cases.title}
              </h2>
              <p className="mt-4 text-base leading-8 text-[color:var(--v0-text-2)]">{copy.cases.description}</p>
            </div>

            <div className="space-y-5">
              {copy.cases.rows.map((row, index) => (
                <article key={row.title} className="grid gap-4 lg:grid-cols-[0.34fr_0.66fr] lg:items-stretch">
                  <div className="studio-home-panel flex h-full flex-col rounded-[28px] p-6">
                    <div className="grid h-12 w-12 place-items-center rounded-full border border-[color:var(--v0-border)] bg-white text-[color:var(--v0-text)] shadow-[0_10px_20px_-18px_rgba(48,72,112,0.22)]">
                      {[ScissorsSquare, Layers3, Sparkles][index] ? (
                        (() => {
                          const Icon = [ScissorsSquare, Layers3, Sparkles][index] ?? ScissorsSquare;
                          return <Icon className="h-5 w-5" />;
                        })()
                      ) : null}
                    </div>
                    <h3 className="mt-7 text-[1.65rem] font-semibold tracking-[-0.05em] text-[color:var(--v0-text)]">{row.title}</h3>
                    <p className="mt-4 text-base leading-7 text-[color:var(--v0-text-2)]">{row.description}</p>
                    <div className="mt-6 flex flex-wrap gap-2">
                      {row.tags.map((tag) => (
                        <span key={tag} className="rounded-full border border-[color:var(--v0-border)] bg-white/75 px-3 py-1.5 text-xs font-medium text-[color:var(--v0-text-2)]">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="studio-home-panel rounded-[28px] p-3 sm:p-4">
                    <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-stretch">
                      <StudioCompareMedia label={row.beforeLabel} src={row.beforeImage} contain={row.beforeContain} />
                      <div className="relative hidden items-center justify-center md:flex">
                        <span className="grid h-9 w-9 place-items-center rounded-full border border-[color:var(--v0-border)] bg-white text-sm font-medium text-[color:var(--v0-text-2)] shadow-[0_10px_24px_-20px_rgba(48,72,112,0.28)]">
                          |
                        </span>
                      </div>
                      <StudioCompareMedia
                        label={row.afterLabel}
                        src={row.afterImage}
                        contain={row.afterContain}
                        surface={row.afterSurface}
                      />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="workflow" className="v0-section pt-4">
          <div className="v0-shell space-y-7">
            <div className="mx-auto max-w-3xl text-center">
              <p className="v0-eyebrow">{copy.workflow.eyebrow}</p>
              <h2 className="mt-4 text-[clamp(2.2rem,4vw,3.35rem)] font-semibold tracking-[-0.06em] text-[color:var(--v0-text)]">
                {copy.workflow.title}
              </h2>
              <p className="mt-4 text-base leading-8 text-[color:var(--v0-text-2)]">{copy.workflow.description}</p>
            </div>

            <div className="grid gap-5 lg:grid-cols-[0.3fr_0.7fr]">
              <div className="studio-home-panel rounded-[30px] p-4">
                <div className="overflow-hidden rounded-[24px] border border-[color:var(--v0-border)] bg-[rgba(255,255,255,0.68)]">
                  {copy.workflow.steps.map((step, index) => (
                    <div
                      key={step}
                      className={[
                        "grid grid-cols-[48px_1fr] gap-3 px-4 py-4",
                        index === 0 ? "" : "border-t border-[color:var(--v0-border)]",
                      ].join(" ")}
                    >
                      <div className="grid h-9 w-9 place-items-center rounded-full border border-[color:var(--v0-border)] bg-white text-sm font-semibold text-[color:var(--v0-text)]">
                        {String(index + 1).padStart(2, "0")}
                      </div>
                      <div>
                        <p className="text-base font-semibold text-[color:var(--v0-text)]">{step}</p>
                        <p className="mt-1 text-sm leading-6 text-[color:var(--v0-text-2)]">
                          {index === 0 && "支持单图上传与分组管理"}
                          {index === 1 && "按任务选择最合适的处理模式"}
                          {index === 2 && "批量运行或单次精修都保持统一节奏"}
                          {index === 3 && "通过前后对比完成细节复核"}
                          {index === 4 && "导出可用格式，交付最终成果"}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="studio-home-panel rounded-[30px] p-4 sm:p-5">
                <div className="overflow-hidden rounded-[26px] border border-[color:var(--v0-border)] bg-white">
                  <Image
                    src="/workspace-demo/reference-ui.png"
                    alt="Unified workspace interface"
                    width={1536}
                    height={1024}
                    unoptimized
                    className="h-auto w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="image-tools" className="v0-section pt-4">
          <div className="v0-shell space-y-7">
            <div className="mx-auto max-w-3xl text-center">
              <p className="v0-eyebrow">{copy.tools.eyebrow}</p>
              <h2 className="mt-4 text-[clamp(2.2rem,4vw,3.2rem)] font-semibold tracking-[-0.06em] text-[color:var(--v0-text)]">
                {copy.tools.title}
              </h2>
              <p className="mt-4 text-base leading-8 text-[color:var(--v0-text-2)]">{copy.tools.description}</p>
            </div>

            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
              {toolItems.map((tool) => (
                <Link
                  key={tool.slug}
                  href={tool.href}
                  className="studio-home-panel group rounded-[24px] p-5 transition hover:-translate-y-1 hover:shadow-[0_24px_40px_-30px_rgba(48,72,112,0.18)]"
                >
                  <div className="grid h-11 w-11 place-items-center rounded-full border border-[color:var(--v0-border)] bg-white text-[color:var(--v0-text)] shadow-[0_10px_20px_-18px_rgba(48,72,112,0.22)]">
                    <tool.Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-lg font-semibold tracking-[-0.04em] text-[color:var(--v0-text)]">{tool.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-[color:var(--v0-text-2)]">{tool.description}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="v0-section pb-12 pt-4 md:pb-16">
          <div className="v0-shell">
            <div className="studio-home-panel rounded-[34px] px-6 py-10 text-center sm:px-10 sm:py-12">
              <h2 className="text-[clamp(2.15rem,4vw,3.2rem)] font-semibold tracking-[-0.06em] text-[color:var(--v0-text)]">
                {finalTitle}
              </h2>
              <p className="mx-auto mt-4 max-w-3xl text-base leading-8 text-[color:var(--v0-text-2)]">{finalDescription}</p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link href={localizePath(locale, "/workspace")} className="studio-home-dark-button justify-center sm:min-w-[176px]">
                  {copy.final.primaryCta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href={localizePath(locale, "/pricing")}
                  className="inline-flex h-12 items-center justify-center rounded-2xl border border-[color:var(--v0-border)] bg-white px-6 text-sm font-medium text-[color:var(--v0-text)] transition hover:border-[color:var(--v0-border-strong)] hover:bg-[rgba(255,255,255,0.88)] sm:min-w-[176px]"
                >
                  {copy.final.secondaryCta}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[color:var(--v0-border)] px-5 pb-10 pt-8 md:px-8 md:pb-12">
        <div className="mx-auto grid w-full max-w-[1320px] gap-8 lg:grid-cols-[1.1fr_0.7fr_0.7fr_0.7fr_1fr]">
          <div className="space-y-5">
            <StudioBrand />
            <p className="max-w-[30rem] text-sm leading-7 text-[color:var(--v0-text-2)]">{copy.footer.tagline}</p>
            <div className="flex items-center gap-3 text-[color:var(--v0-text-2)]">
              <span className="grid h-9 w-9 place-items-center rounded-full border border-[color:var(--v0-border)] bg-white">◎</span>
              <span className="grid h-9 w-9 place-items-center rounded-full border border-[color:var(--v0-border)] bg-white">◌</span>
              <span className="grid h-9 w-9 place-items-center rounded-full border border-[color:var(--v0-border)] bg-white">◐</span>
            </div>
          </div>

          <div className="space-y-4">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[color:var(--v0-text-3)]">{copy.footer.product}</p>
            <div className="grid gap-3 text-sm text-[color:var(--v0-text-2)]">
              <Link href={localizePath(locale, "/#image-tools")} className="studio-home-footer-link">
                {copy.nav.tools}
              </Link>
              <Link href={localizePath(locale, "/#workflow")} className="studio-home-footer-link">
                {copy.nav.solutions}
              </Link>
              <Link href={localizePath(locale, "/pricing")} className="studio-home-footer-link">
                {copy.nav.pricing}
              </Link>
            </div>
          </div>

          <div className="space-y-4">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[color:var(--v0-text-3)]">{copy.footer.resources}</p>
            <div className="grid gap-3 text-sm text-[color:var(--v0-text-2)]">
              <Link href={localizePath(locale, "/blogs")} className="studio-home-footer-link">
                {copy.nav.resources}
              </Link>
              <Link href={localizePath(locale, "/#cases")} className="studio-home-footer-link">
                {copy.nav.cases}
              </Link>
              <Link href={localizePath(locale, "/workspace")} className="studio-home-footer-link">
                工作台
              </Link>
            </div>
          </div>

          <div className="space-y-4">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[color:var(--v0-text-3)]">{copy.footer.company}</p>
            <div className="grid gap-3 text-sm text-[color:var(--v0-text-2)]">
              <Link href={localizePath(locale, "/login")} className="studio-home-footer-link">
                {copy.nav.login}
              </Link>
              <Link href={localizePath(locale, "/register")} className="studio-home-footer-link">
                注册
              </Link>
              <Link href={localizePath(locale, "/pricing")} className="studio-home-footer-link">
                联系我们
              </Link>
            </div>
          </div>

          <div className="space-y-4">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[color:var(--v0-text-3)]">{copy.footer.subscribe}</p>
            <p className="text-sm leading-7 text-[color:var(--v0-text-2)]">{copy.footer.subscribeDescription}</p>
            <form className="flex items-center gap-2 rounded-[22px] border border-[color:var(--v0-border)] bg-white p-2">
              <input
                type="email"
                placeholder={copy.footer.subscribePlaceholder}
                className="min-w-0 flex-1 border-0 bg-transparent px-3 py-2 text-sm text-[color:var(--v0-text)] outline-none placeholder:text-[color:var(--v0-text-3)]"
              />
              <button type="button" className="studio-home-dark-button h-11 w-11 justify-center rounded-2xl px-0">
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>

        <div className="mx-auto mt-8 flex w-full max-w-[1320px] items-center justify-between gap-4 border-t border-[color:var(--v0-border)] pt-6 text-sm text-[color:var(--v0-text-3)]">
          <p>{copy.footer.copyright}</p>
          <div className="flex items-center gap-5">
            <span>服务条款</span>
            <span>隐私政策</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
