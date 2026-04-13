import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, Eraser, ImageUp, Layers3, ScissorsSquare, Sparkles } from "lucide-react";

import { AuthForm } from "@/components/auth/auth-form";
import { LandingShell } from "@/components/layout/landing-shell";
import { WorkbenchShell } from "@/components/layout/workbench-shell";
import { getLocaleMessages, getToolMarketingEntry } from "@/config/marketing";
import { getToolStageCopy, getToolStageMedia, v0Gallery } from "@/config/tool-media";
import { getV0SiteCopy, getV0ToolCopy, type V0ExampleCard, type V0SiteCopy, type V0ToolCardCopy } from "@/config/v0-content";
import { localizePath } from "@/lib/i18n";
import { getCmsOpsConfig } from "@/lib/cms/payload-service";
import { filterPublicImageTools, PUBLIC_IMAGE_TOOL_SLUGS } from "@/lib/public-tools";
import { absoluteUrl } from "@/lib/seo";
import { buildWorkspaceToolHref } from "@/lib/workspace-routing";
import { fetchTools } from "@/services/tools";
import type { ToolSummary } from "@/types/contracts";
import type { CmsHomeContentOverride, CmsPricingContentOverride, CmsToolLandingContentOverride } from "@/types/cms";
import type { Locale } from "@/types/marketing";

import { StructuredData } from "./structured-data";
import { PricingPlans } from "./pricing-plans";
import { Reveal } from "./reveal";
import { SmoothScroll } from "./smooth-scroll";
import { HomeHeroShowcase } from "./home-hero-showcase";
import { AlternatingStorySection, type AlternatingStoryItem } from "./alternating-story-section";
import { HomeBentoMarquee } from "./home-bento-marquee";
import { AdaptiveOverlayCopy } from "../shared/adaptive-overlay-copy";

const iconMap = {
  "background-remover": ScissorsSquare,
  "image-upscaler": ImageUp,
  "magic-eraser": Eraser,
  "change-background": Layers3,
  "watermark-remover": Sparkles,
} satisfies Record<string, typeof Sparkles>;

const marketingLocaleCopy: Record<
  Locale,
  {
    createAccount: string;
    openWorkspace: string;
    modeHeadingTitle: string;
    faqTitle: string;
  }
> = {
  en: {
    createAccount: "Create account",
    openWorkspace: "Open workspace",
    modeHeadingTitle: "Pick the mode, then enter the run",
    faqTitle: "FAQ",
  },
  "zh-CN": {
    createAccount: "创建账户",
    openWorkspace: "打开工作台",
    modeHeadingTitle: "先选模式，再进入执行",
    faqTitle: "FAQ",
  },
  fr: {
    createAccount: "Créer un compte",
    openWorkspace: "Ouvrir l’espace",
    modeHeadingTitle: "Choisissez le mode, puis lancez l’exécution",
    faqTitle: "FAQ",
  },
  es: {
    createAccount: "Crear cuenta",
    openWorkspace: "Abrir espacio de trabajo",
    modeHeadingTitle: "Elige el modo y luego ejecuta",
    faqTitle: "FAQ",
  },
};

const homeToolSectionCopy: Record<
  Locale,
  {
    viewMoreLabel: string;
  }
> = {
  en: {
    viewMoreLabel: "View Full Tool List",
  },
  "zh-CN": {
    viewMoreLabel: "查看更多完整功能列表",
  },
  fr: {
    viewMoreLabel: "Voir la liste complète des outils",
  },
  es: {
    viewMoreLabel: "Ver la lista completa de herramientas",
  },
};

const toolDetailLocaleCopy: Record<
  Locale,
  {
    executeHint: string;
    openInWorkspaceLabel: string;
    browseAllToolsLabel: string;
  }
> = {
  en: {
    executeHint: "This page is for SEO and capability overview. Use the unified workspace to run and download results.",
    openInWorkspaceLabel: "Run In Unified Workspace",
    browseAllToolsLabel: "Browse All Tools",
  },
  "zh-CN": {
    executeHint: "当前页面用于 SEO 与能力说明，执行请进入统一工作台。",
    openInWorkspaceLabel: "在统一工作台中运行",
    browseAllToolsLabel: "查看全部工具",
  },
  fr: {
    executeHint: "Cette page sert au SEO et à la présentation. Lancez l’exécution depuis le workspace unifié.",
    openInWorkspaceLabel: "Exécuter dans le workspace unifié",
    browseAllToolsLabel: "Voir tous les outils",
  },
  es: {
    executeHint: "Esta página es para SEO y presentación. Ejecuta y descarga desde el workspace unificado.",
    openInWorkspaceLabel: "Ejecutar en workspace unificado",
    browseAllToolsLabel: "Ver todas las herramientas",
  },
};

const HOME_TOOL_ROW_VISIBLE_COUNT = 3;

function mergeLocaleLink(base: { label: string; href: string }, override?: { label?: string; href?: string }) {
  return {
    ...base,
    label: override?.label ?? base.label,
    href: override?.href ?? base.href,
  };
}

function mergeHomeCopy(base: V0SiteCopy["home"], override?: CmsHomeContentOverride): V0SiteCopy["home"] {
  if (!override) {
    return base;
  }

  return {
    ...base,
    ...override,
    primaryCta: mergeLocaleLink(base.primaryCta, override.primaryCta),
    secondaryCta: mergeLocaleLink(base.secondaryCta, override.secondaryCta),
  };
}

function mergePricingCopy(base: V0SiteCopy["pricing"], override?: CmsPricingContentOverride): V0SiteCopy["pricing"] {
  if (!override) {
    return base;
  }

  return {
    ...base,
    ...override,
    plans: override.plans ?? base.plans,
    faq: override.faq ?? base.faq,
  };
}

/**
 * 统一把“进入执行工作台”的 CTA 跳转到 `/workspace`。
 *
 * 兼容策略：
 * - 旧配置里的 `/tools` 入口会自动映射到独立工作台首页；
 * - 旧配置里的 `/tools/{slug}`（含 `#workspace`）会映射到 `/workspace?tool={slug}`；
 * - 非工具执行类链接保持原始站点路由。
 */
function resolveWorkspaceEntryHref(locale: Locale, href?: string | null): string {
  const normalized = href?.trim();
  if (!normalized) {
    return localizePath(locale, "/workspace");
  }

  const [pathOnly] = normalized.split("#");
  const [pathname] = pathOnly.split("?");

  if (pathname === "/tools") {
    return localizePath(locale, "/workspace");
  }

  const toolMatch = pathname.match(/^\/tools\/([^/]+)$/);
  if (toolMatch?.[1]) {
    return buildWorkspaceToolHref(locale, toolMatch[1]);
  }

  return localizePath(locale, normalized);
}

function resolveLocalizedHref(locale: Locale, href?: string | null, fallback = "/"): string {
  const normalized = href?.trim();
  if (!normalized) {
    return localizePath(locale, fallback);
  }

  return localizePath(locale, normalized);
}

const alternatingSectionCopy: Record<
  Locale,
  {
    home: {
      eyebrow: string;
      title: string;
      description: string;
      items: AlternatingStoryItem[];
    };
    pricing: {
      eyebrow: string;
      title: string;
      description: string;
      items: AlternatingStoryItem[];
    };
    workspace: {
      eyebrow: string;
      title: string;
      description: string;
      items: AlternatingStoryItem[];
    };
  }
> = {
  en: {
    home: {
      eyebrow: "Workflow Notes",
      title: "Explain the journey with visual paragraphs",
      description:
        "Use alternating image-and-copy blocks to make complex workflow value easier to scan, especially for first-time visitors.",
      items: [
        {
          id: "home-story-1",
          badge: "Capture",
          title: "Show users the before/after context first",
          description:
            "A concise visual paragraph helps users understand what the output quality should look like before they enter the workspace.",
          image: { src: v0Gallery[0].src, alt: v0Gallery[0].alt },
        },
        {
          id: "home-story-2",
          badge: "Operate",
          title: "Keep every step focused and readable",
          description:
            "Users should quickly see what to upload, what to adjust, and where to validate the result without reading long feature walls.",
          image: { src: v0Gallery[2].src, alt: v0Gallery[2].alt },
        },
        {
          id: "home-story-3",
          badge: "Deliver",
          title: "Close the loop with export-ready clarity",
          description:
            "The final paragraph reinforces confidence: run tool, review detail, then ship an asset suitable for storefronts and campaigns.",
          image: { src: v0Gallery[4].src, alt: v0Gallery[4].alt },
        },
      ],
    },
    pricing: {
      eyebrow: "Plan Guidance",
      title: "Pricing context should be visual and direct",
      description:
        "Teams make faster decisions when plan differences are explained in scenario-based paragraphs rather than isolated numbers.",
      items: [
        {
          id: "pricing-story-1",
          badge: "Starter",
          title: "Begin with low-risk evaluation",
          description:
            "Use Starter when the team is validating quality consistency and execution flow before committing larger monthly volume.",
          image: { src: v0Gallery[1].src, alt: v0Gallery[1].alt },
        },
        {
          id: "pricing-story-2",
          badge: "Scale",
          title: "Move up when output demand becomes predictable",
          description:
            "When jobs become daily and review cadence speeds up, Pro or Business usually pays off through throughput and stability.",
          image: { src: v0Gallery[3].src, alt: v0Gallery[3].alt },
        },
      ],
    },
    workspace: {
      eyebrow: "Workspace Flow",
      title: "Turn the runbook into visual execution blocks",
      description:
        "Inside the workspace, alternating visual paragraphs help teams stay aligned on execution quality, review rhythm, and delivery standards.",
      items: [
        {
          id: "workspace-story-1",
          badge: "Prepare",
          title: "Confirm input quality before each run",
          description:
            "A quick preflight habit reduces retries: check source clarity, keep composition intent, and align target edits before triggering execution.",
          image: { src: v0Gallery[0].src, alt: v0Gallery[0].alt },
        },
        {
          id: "workspace-story-2",
          badge: "Review",
          title: "Validate edge details with a consistent checklist",
          description:
            "Teams should inspect texture continuity, contour cleanliness, and lighting consistency to avoid hidden quality drift at scale.",
          image: { src: v0Gallery[4].src, alt: v0Gallery[4].alt },
        },
      ],
    },
  },
  "zh-CN": {
    home: {
      eyebrow: "流程说明",
      title: "用图文交错段落把流程讲清楚",
      description:
        "通过“图片 + 说明”的交错段落，把复杂能力拆成易扫读的信息块，帮助首次访问用户更快理解价值。",
      items: [
        {
          id: "home-story-1",
          badge: "理解结果",
          title: "先让用户看到可达到的结果质感",
          description:
            "在进入工作台之前，先用简短图文说明目标输出状态，能明显降低试错成本和预期偏差。",
          image: { src: v0Gallery[0].src, alt: v0Gallery[0].alt },
        },
        {
          id: "home-story-2",
          badge: "执行过程",
          title: "把上传、设置和检查分层表达",
          description:
            "用户应快速知道“传什么、改什么、看哪里”，而不是在长段功能文案里自己找路径。",
          image: { src: v0Gallery[2].src, alt: v0Gallery[2].alt },
        },
        {
          id: "home-story-3",
          badge: "交付结果",
          title: "强调可直接交付的最终闭环",
          description:
            "通过图文段落明确“执行 -> 对比 -> 下载”的闭环，让用户更有把握将结果直接用于业务场景。",
          image: { src: v0Gallery[4].src, alt: v0Gallery[4].alt },
        },
      ],
    },
    pricing: {
      eyebrow: "方案说明",
      title: "价格说明也需要直观场景化表达",
      description:
        "相比纯数字罗列，带场景的图文段落更容易帮助团队快速判断当前阶段应该选哪个方案。",
      items: [
        {
          id: "pricing-story-1",
          badge: "Starter",
          title: "先用低风险方式验证流程",
          description:
            "当团队还在验证质量稳定性与协作节奏时，先用基础方案通常更稳妥。",
          image: { src: v0Gallery[1].src, alt: v0Gallery[1].alt },
        },
        {
          id: "pricing-story-2",
          badge: "扩展阶段",
          title: "需求稳定后再放大吞吐能力",
          description:
            "当任务进入高频执行、结果复用增加时，再升级到更高方案可以更高效支撑生产节奏。",
          image: { src: v0Gallery[3].src, alt: v0Gallery[3].alt },
        },
      ],
    },
    workspace: {
      eyebrow: "工作台流程",
      title: "把执行规范做成图文交错段落",
      description:
        "在工作台中用图文段落承接操作规范，可以让团队在执行质量、复核节奏和交付标准上更快达成一致。",
      items: [
        {
          id: "workspace-story-1",
          badge: "执行前检查",
          title: "每次运行前先确认输入质量",
          description:
            "先检查原图清晰度、构图意图和目标修改范围，再开始执行，能有效减少反复返工。",
          image: { src: v0Gallery[0].src, alt: v0Gallery[0].alt },
        },
        {
          id: "workspace-story-2",
          badge: "结果复核",
          title: "用统一标准检查边缘与细节",
          description:
            "重点复核纹理连续性、边缘干净度和光线一致性，避免在高频产出阶段出现隐性质量波动。",
          image: { src: v0Gallery[4].src, alt: v0Gallery[4].alt },
        },
      ],
    },
  },
  fr: {
    home: {
      eyebrow: "Notes de workflow",
      title: "Expliquez le parcours avec des paragraphes visuels",
      description:
        "Utilisez des blocs alternés image + texte pour rendre la valeur d’un workflow complexe plus facile à parcourir.",
      items: [
        {
          id: "home-story-1",
          badge: "Capture",
          title: "Montrez d’abord le contexte avant/après",
          description:
            "Un paragraphe visuel concis aide les utilisateurs à comprendre le niveau de qualité attendu avant d’entrer dans le workspace.",
          image: { src: v0Gallery[0].src, alt: v0Gallery[0].alt },
        },
        {
          id: "home-story-2",
          badge: "Opérer",
          title: "Gardez chaque étape ciblée et lisible",
          description:
            "Les utilisateurs doivent vite voir quoi importer, quoi ajuster et où vérifier le résultat sans lire de longs murs de fonctionnalités.",
          image: { src: v0Gallery[2].src, alt: v0Gallery[2].alt },
        },
        {
          id: "home-story-3",
          badge: "Livrer",
          title: "Fermez la boucle avec une sortie prête à l’export",
          description:
            "Le dernier paragraphe renforce la confiance : exécuter, vérifier le détail, puis livrer un asset prêt pour boutique et campagne.",
          image: { src: v0Gallery[4].src, alt: v0Gallery[4].alt },
        },
      ],
    },
    pricing: {
      eyebrow: "Guide des plans",
      title: "Le contexte tarifaire doit rester visuel et direct",
      description:
        "Les équipes décident plus vite lorsque les différences de plans sont expliquées par des scénarios plutôt que par des chiffres isolés.",
      items: [
        {
          id: "pricing-story-1",
          badge: "Starter",
          title: "Commencez par une évaluation à faible risque",
          description:
            "Utilisez Starter lorsque l’équipe valide d’abord la cohérence de qualité et le flux d’exécution avant d’augmenter le volume.",
          image: { src: v0Gallery[1].src, alt: v0Gallery[1].alt },
        },
        {
          id: "pricing-story-2",
          badge: "Scale",
          title: "Montez en gamme quand la demande devient prévisible",
          description:
            "Quand les jobs deviennent quotidiens et que la cadence augmente, Pro ou Business apporte généralement plus de stabilité.",
          image: { src: v0Gallery[3].src, alt: v0Gallery[3].alt },
        },
      ],
    },
    workspace: {
      eyebrow: "Flux workspace",
      title: "Transformez la procédure en blocs d’exécution visuels",
      description:
        "Dans le workspace, des paragraphes visuels alternés aident les équipes à rester alignées sur la qualité d’exécution et les standards.",
      items: [
        {
          id: "workspace-story-1",
          badge: "Préparer",
          title: "Validez la qualité d’entrée avant chaque run",
          description:
            "Une vérification rapide réduit les retouches : clarté source, intention de cadrage et objectif d’édition avant l’exécution.",
          image: { src: v0Gallery[0].src, alt: v0Gallery[0].alt },
        },
        {
          id: "workspace-story-2",
          badge: "Revue",
          title: "Vérifiez les détails avec une checklist stable",
          description:
            "Inspectez continuité de texture, propreté des contours et cohérence lumineuse pour éviter la dérive qualité à grande échelle.",
          image: { src: v0Gallery[4].src, alt: v0Gallery[4].alt },
        },
      ],
    },
  },
  es: {
    home: {
      eyebrow: "Notas de flujo",
      title: "Explica el recorrido con párrafos visuales",
      description:
        "Usa bloques alternados de imagen y texto para que un flujo complejo sea más fácil de entender para usuarios nuevos.",
      items: [
        {
          id: "home-story-1",
          badge: "Captura",
          title: "Muestra primero el contexto antes/después",
          description:
            "Un párrafo visual breve ayuda a entender la calidad esperada antes de entrar al espacio de trabajo.",
          image: { src: v0Gallery[0].src, alt: v0Gallery[0].alt },
        },
        {
          id: "home-story-2",
          badge: "Operar",
          title: "Mantén cada paso enfocado y legible",
          description:
            "El usuario debe ver rápido qué subir, qué ajustar y dónde validar el resultado sin leer bloques largos.",
          image: { src: v0Gallery[2].src, alt: v0Gallery[2].alt },
        },
        {
          id: "home-story-3",
          badge: "Entregar",
          title: "Cierra el ciclo con claridad de exportación",
          description:
            "El párrafo final refuerza la confianza: ejecutar, revisar detalle y entregar un asset listo para tienda y campañas.",
          image: { src: v0Gallery[4].src, alt: v0Gallery[4].alt },
        },
      ],
    },
    pricing: {
      eyebrow: "Guía de planes",
      title: "El contexto de precios debe ser visual y directo",
      description:
        "Los equipos deciden más rápido cuando las diferencias de plan se explican con escenarios en lugar de números aislados.",
      items: [
        {
          id: "pricing-story-1",
          badge: "Starter",
          title: "Empieza con una evaluación de bajo riesgo",
          description:
            "Usa Starter cuando el equipo está validando consistencia de calidad y flujo antes de subir volumen mensual.",
          image: { src: v0Gallery[1].src, alt: v0Gallery[1].alt },
        },
        {
          id: "pricing-story-2",
          badge: "Escala",
          title: "Sube de plan cuando la demanda sea predecible",
          description:
            "Cuando las ejecuciones son diarias y la revisión se acelera, Pro o Business suelen aportar más rendimiento y estabilidad.",
          image: { src: v0Gallery[3].src, alt: v0Gallery[3].alt },
        },
      ],
    },
    workspace: {
      eyebrow: "Flujo de workspace",
      title: "Convierte la guía operativa en bloques visuales",
      description:
        "Dentro del workspace, los párrafos visuales alternados ayudan a alinear calidad, revisión y estándares de entrega.",
      items: [
        {
          id: "workspace-story-1",
          badge: "Preparar",
          title: "Confirma la calidad de entrada antes de cada ejecución",
          description:
            "Un preflight rápido reduce retrabajo: revisa claridad de origen, intención de composición y objetivo de edición.",
          image: { src: v0Gallery[0].src, alt: v0Gallery[0].alt },
        },
        {
          id: "workspace-story-2",
          badge: "Revisión",
          title: "Valida bordes y detalle con checklist consistente",
          description:
            "Revisa continuidad de textura, limpieza de contornos y consistencia de iluminación para evitar desviaciones de calidad.",
          image: { src: v0Gallery[4].src, alt: v0Gallery[4].alt },
        },
      ],
    },
  },
};

function StageImage({
  src,
  alt,
  className,
  imageClassName,
  priority = false,
}: {
  src: string;
  alt: string;
  className?: string;
  imageClassName?: string;
  priority?: boolean;
}) {
  return (
    <div className={["relative overflow-hidden rounded-[28px] border border-zinc-800 bg-zinc-900/70", className].filter(Boolean).join(" ")}>
      <Image
        src={src}
        alt={alt}
        fill
        unoptimized
        priority={priority}
        sizes="(max-width: 768px) 100vw, (max-width: 1280px) 60vw, 40vw"
        className={["object-cover", imageClassName].filter(Boolean).join(" ")}
      />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(5,7,11,0.02)_0%,rgba(5,7,11,0.18)_38%,rgba(5,7,11,0.78)_100%)]" />
    </div>
  );
}

function SectionHeading({ eyebrow, title, description, center = false }: { eyebrow: string; title: string; description: string; center?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-3xl space-y-4 text-center" : "space-y-4"}>
      <p className="v0-eyebrow">{eyebrow}</p>
      <h2 className="text-pretty text-4xl font-semibold leading-[0.94] tracking-[-0.065em] text-white sm:text-[3.5rem]" style={{ fontFamily: "var(--font-cal-sans), sans-serif" }}>
        {title}
      </h2>
      <p className={center ? "mx-auto max-w-[760px] text-base leading-8 text-zinc-400" : "max-w-[760px] text-base leading-8 text-zinc-400"}>{description}</p>
    </div>
  );
}

function ExampleCard({ item, imageIndex }: { item: V0ExampleCard; imageIndex: number }) {
  const image = v0Gallery[(imageIndex + 1) % v0Gallery.length] ?? v0Gallery[0];

  return (
    <article className="overflow-hidden rounded-[30px] border border-zinc-800 bg-zinc-900/70 p-4 shadow-[0_28px_90px_-56px_rgba(0,0,0,0.58)] backdrop-blur-xl">
      <StageImage src={image.src} alt={image.alt} className="aspect-[1.12/0.92] rounded-[24px]" imageClassName="scale-[1.04]" />
      <div className="mt-4 space-y-3">
        <span className="inline-flex rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-300">
          {item.tag}
        </span>
        <h3 className="text-xl font-semibold tracking-[-0.04em] text-white">{item.title}</h3>
        <p className="text-sm leading-7 text-zinc-400">{item.description}</p>
      </div>
    </article>
  );
}

function ToolCard({
  locale,
  tool,
  isActive,
}: {
  locale: Locale;
  tool: V0ToolCardCopy;
  isActive: boolean;
}) {
  const media = getToolStageMedia(tool.slug);
  const Icon = iconMap[tool.slug] ?? Sparkles;
  const messages = getLocaleMessages(locale);

  return (
    <article data-testid="tool-card" data-tool-slug={tool.slug} className="group overflow-hidden rounded-[30px] border border-zinc-800 bg-zinc-900/70 p-4 transition-all duration-300 hover:-translate-y-1 hover:border-zinc-700">
      <div className="relative overflow-hidden rounded-[24px] border border-zinc-800 bg-zinc-900/80">
        <div className="relative aspect-[1.08/0.96] overflow-hidden">
          <Image
            src={media.primary.src}
            alt={media.primary.alt}
            fill
            unoptimized
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition duration-500 group-hover:scale-[1.04]"
          />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(5,7,11,0.02)_0%,rgba(5,7,11,0.16)_42%,rgba(5,7,11,0.88)_100%)]" />
          <div className="absolute left-4 right-4 top-4 flex items-center justify-between gap-3">
            <span className="rounded-full border border-zinc-700 bg-zinc-900/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-300">
              {tool.eyebrow}
            </span>
            <span className="rounded-full border border-zinc-700 bg-zinc-900/80 px-3 py-1 text-[11px] font-medium text-zinc-300">
              {isActive ? messages.common.activeLabel : messages.common.inactiveLabel}
            </span>
          </div>
          <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4">
            <AdaptiveOverlayCopy
              imageSrc={media.primary.src}
              title={tool.title}
              description={tool.description}
              titleClassName="text-2xl font-semibold tracking-[-0.05em]"
              descriptionClassName="mt-2 max-w-[26rem] text-sm leading-7"
            />
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-zinc-700 bg-zinc-900/80 text-white">
              <Icon className="h-5 w-5" />
            </span>
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {tool.tags.map((tag) => (
          <span key={tag} className="rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-300">
            {tag}
          </span>
        ))}
      </div>
      <div className="mt-5 flex items-center justify-between gap-4">
        <span className="text-xs uppercase tracking-[0.18em] text-zinc-500">{getToolStageCopy(locale, tool.slug).overlayLabel}</span>
        <Link href={buildWorkspaceToolHref(locale, tool.slug)} className="v0-btn v0-btn-secondary">
          {tool.ctaLabel}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}

function ToolCardSkeleton({ index }: { index: number }) {
  return (
    <article
      aria-hidden="true"
      className="overflow-hidden rounded-[30px] border border-zinc-800 bg-zinc-900/70 p-4"
    >
      <div className="relative overflow-hidden rounded-[24px] border border-zinc-800 bg-zinc-900/80">
        <div className="aspect-[1.08/0.96] animate-pulse bg-zinc-800/70" />
      </div>
      <div className="mt-4 flex gap-2">
        {Array.from({ length: 2 }, (_, tagIndex) => (
          <span
            key={`${index}-tag-${tagIndex}`}
            className="h-7 w-20 animate-pulse rounded-full border border-zinc-800 bg-zinc-900"
          />
        ))}
      </div>
      <div className="mt-5 flex items-center justify-between gap-4">
        <span className="h-4 w-28 animate-pulse rounded bg-zinc-800/80" />
        <span className="h-10 w-32 animate-pulse rounded-full border border-zinc-800 bg-zinc-900" />
      </div>
    </article>
  );
}

function ToolCardsFallbackGrid({ count = 5 }: { count?: number }) {
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }, (_, index) => (
        <ToolCardSkeleton key={`tool-card-skeleton-${index}`} index={index} />
      ))}
    </div>
  );
}

function WorkspaceHeroStage({ locale }: { locale: Locale }) {
  const copy = getV0SiteCopy(locale).workspace;
  const images = [v0Gallery[1], v0Gallery[3], v0Gallery[4]];

  return (
    <Reveal
      eager
      className="v0-gradient-border v0-grid-backdrop rounded-[36px] border border-zinc-800 p-3 shadow-[0_34px_90px_-60px_rgba(0,0,0,0.68)] backdrop-blur-2xl lg:p-4"
    >
      <div className="grid gap-4 xl:grid-cols-[1.18fr_0.82fr]">
        <StageImage src={images[0].src} alt={images[0].alt} className="aspect-[1.7/1] min-h-[300px]" imageClassName="scale-[1.03]" />
        <div className="grid gap-4">
          <div className="rounded-[28px] border border-zinc-800 bg-zinc-900/80 p-5 backdrop-blur-xl">
            <p className="v0-eyebrow">Recommended flow</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-white" style={{ fontFamily: "var(--font-instrument-sans), sans-serif" }}>
              {copy.quickStartTitle}
            </h2>
            <p className="mt-3 text-sm leading-7 text-zinc-400">{copy.quickStartDescription}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {images.slice(1).map((image, index) => (
              <StageImage key={image.src} src={image.src} alt={image.alt} className="aspect-[1/1.02] min-h-[180px]" imageClassName={index === 0 ? "scale-[1.04]" : "scale-[1.06] grayscale-[0.08]"} />
            ))}
          </div>
        </div>
      </div>
    </Reveal>
  );
}

function buildToolCardsWithOps(
  locale: Locale,
  tools: ToolSummary[],
  hiddenToolSlugs: string[],
): Array<V0ToolCardCopy & { isActive: boolean }> {
  const filtered = filterPublicImageTools(tools);
  const hiddenToolSet = new Set(hiddenToolSlugs);

  return [...filtered]
    .filter((tool) => !hiddenToolSet.has(tool.slug))
    .sort((left, right) => PUBLIC_IMAGE_TOOL_SLUGS.indexOf(left.slug as (typeof PUBLIC_IMAGE_TOOL_SLUGS)[number]) - PUBLIC_IMAGE_TOOL_SLUGS.indexOf(right.slug as (typeof PUBLIC_IMAGE_TOOL_SLUGS)[number]))
    .flatMap((tool) => {
      const copy = getV0ToolCopy(locale, tool.slug);
      if (!copy) {
        return [];
      }
      return [{ ...copy, isActive: tool.is_active }];
    });
}

async function HomeToolCardsSection({
  locale,
  toolsPromise,
}: {
  locale: Locale;
  toolsPromise: Promise<ToolSummary[]>;
}) {
  const [toolsData, opsConfig] = await Promise.all([toolsPromise, getCmsOpsConfig(locale)]);
  const tools = buildToolCardsWithOps(locale, toolsData, opsConfig?.hiddenToolSlugs ?? []);
  const visibleTools = tools.slice(0, HOME_TOOL_ROW_VISIBLE_COUNT);
  const hasMoreTools = tools.length > visibleTools.length;

  return (
    <div className="space-y-5">
      {/* 首页工具区默认只保留一行精选卡片，避免未来工具数量增长后把首页拉得过长。 */}
      <div className="grid gap-5 md:grid-cols-3">
        {visibleTools.map((tool) => (
          <Reveal key={tool.slug}>
            <ToolCard locale={locale} tool={tool} isActive={tool.isActive} />
          </Reveal>
        ))}
      </div>

      {hasMoreTools ? (
        <div className="flex justify-center md:justify-end">
          <Link href={localizePath(locale, "/tools")} className="v0-btn v0-btn-secondary px-6 py-2.5 text-sm">
            {homeToolSectionCopy[locale].viewMoreLabel}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : null}
    </div>
  );
}

async function WorkspaceToolCardsSection({
  locale,
  toolsPromise,
}: {
  locale: Locale;
  toolsPromise: Promise<ToolSummary[]>;
}) {
  const [toolsData, opsConfig] = await Promise.all([toolsPromise, getCmsOpsConfig(locale)]);
  const tools = buildToolCardsWithOps(locale, toolsData, opsConfig?.hiddenToolSlugs ?? []);

  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {tools.map((tool) => (
        <Reveal key={tool.slug}>
          <ToolCard locale={locale} tool={tool} isActive={tool.isActive} />
        </Reveal>
      ))}
    </div>
  );
}

export async function HomePageView({
  locale,
  contentOverride,
}: {
  locale: Locale;
  contentOverride?: CmsHomeContentOverride;
}) {
  const baseSiteCopy = getV0SiteCopy(locale);
  const siteCopy = { ...baseSiteCopy, home: mergeHomeCopy(baseSiteCopy.home, contentOverride) };
  const seoMessages = getLocaleMessages(locale);
  /**
   * 首屏先启动工具目录请求，但不再阻塞整个首页返回。
   *
   * 这样可以让 Hero、导航和其余静态内容先流式输出；即便 `/api/v1/tools`
   * 偶发变慢，用户也不会看到整块区域长时间空白。
   */
  const toolsPromise = fetchTools(locale);
  const websiteUrl = absoluteUrl(localizePath(locale, "/"));

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "AITOOL Studio",
      url: websiteUrl,
      description: seoMessages.home.seo.description,
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "AITOOL Studio",
      url: websiteUrl,
      inLanguage: seoMessages.htmlLang,
      description: seoMessages.home.seo.description,
    },
  ];

  return (
    <SmoothScroll>
      <LandingShell locale={locale}>
        <StructuredData data={structuredData} />

        <section className="v0-section pb-16 pt-10 md:pt-14 lg:pt-18">
          <div className="mx-auto grid w-full max-w-6xl gap-8">
            <Reveal eager className="mx-auto max-w-5xl space-y-6 text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-4 py-2 text-sm text-zinc-300">
                <Sparkles className="h-4 w-4 text-cyan-400" />
                <span>{siteCopy.home.badge}</span>
              </div>
              <h1 className="text-pretty text-5xl font-bold tracking-tight text-white sm:text-6xl lg:text-7xl" style={{ fontFamily: "var(--font-cal-sans), sans-serif" }}>
                {siteCopy.home.title}
              </h1>
              <p className="mx-auto max-w-3xl text-lg leading-8 text-zinc-400">{siteCopy.home.description}</p>
              <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
                <Link href={resolveWorkspaceEntryHref(locale, siteCopy.home.primaryCta.href)} className="v0-btn v0-btn-primary v0-shimmer px-8 py-3 text-base">
                  {siteCopy.home.primaryCta.label}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href={resolveLocalizedHref(locale, siteCopy.home.secondaryCta.href)} className="v0-btn v0-btn-secondary px-8 py-3 text-base">
                  {siteCopy.home.secondaryCta.label}
                </Link>
              </div>
            </Reveal>

            <HomeHeroShowcase locale={locale} />
          </div>
        </section>

        <section id="features" className="v0-section pt-2">
          <div className="mx-auto grid w-full min-w-0 max-w-6xl gap-6 [&>*]:min-w-0">
            <Reveal>
              <SectionHeading eyebrow="Feature grid" title={siteCopy.home.bentoTitle} description={siteCopy.home.bentoDescription} center />
            </Reveal>
            <Reveal>
              <HomeBentoMarquee cards={siteCopy.home.bentoCards} />
            </Reveal>
          </div>
        </section>

        <section className="v0-section pt-2">
          <Reveal>
            <AlternatingStorySection
              eyebrow={alternatingSectionCopy[locale].home.eyebrow}
              title={alternatingSectionCopy[locale].home.title}
              description={alternatingSectionCopy[locale].home.description}
              items={alternatingSectionCopy[locale].home.items}
            />
          </Reveal>
        </section>

        <section id="image-tools" className="v0-section pt-2">
          <div className="mx-auto grid w-full max-w-6xl gap-6">
            <Reveal>
              <SectionHeading eyebrow="Tool set" title={siteCopy.home.toolSectionTitle} description={siteCopy.home.toolSectionDescription} />
            </Reveal>
            <Suspense fallback={<ToolCardsFallbackGrid count={3} />}>
              <HomeToolCardsSection locale={locale} toolsPromise={toolsPromise} />
            </Suspense>
          </div>
        </section>

        <section id="examples" className="v0-section pt-2">
          <div className="mx-auto grid w-full max-w-6xl gap-6">
            <Reveal>
              <SectionHeading eyebrow="Examples" title={siteCopy.home.examplesTitle} description={siteCopy.home.examplesDescription} />
            </Reveal>
            <div className="grid gap-5 md:grid-cols-3">
              {siteCopy.home.examples.map((item, index) => (
                <Reveal key={item.title}>
                  <ExampleCard item={item} imageIndex={index} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="v0-section pb-10 pt-2 md:pb-16">
          <Reveal className="mx-auto max-w-5xl rounded-[36px] border border-zinc-800 bg-zinc-900/80 px-6 py-10 text-center shadow-[0_40px_120px_-72px_rgba(0,0,0,0.72)] backdrop-blur-2xl lg:px-8 lg:py-12">
            <h2 className="text-pretty text-4xl font-bold tracking-tight text-white sm:text-5xl" style={{ fontFamily: "var(--font-cal-sans), sans-serif" }}>
              {siteCopy.home.finalTitle}
            </h2>
            <p className="mx-auto mt-4 max-w-3xl text-lg leading-8 text-zinc-400">{siteCopy.home.finalDescription}</p>
            <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link href={resolveWorkspaceEntryHref(locale, siteCopy.home.primaryCta.href)} className="v0-btn v0-btn-primary v0-shimmer px-8 py-3 text-base">
                {siteCopy.home.primaryCta.label}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href={resolveLocalizedHref(locale, siteCopy.home.secondaryCta.href)} className="v0-btn v0-btn-secondary px-8 py-3 text-base">
                {siteCopy.home.secondaryCta.label}
              </Link>
            </div>
          </Reveal>
        </section>
      </LandingShell>
    </SmoothScroll>
  );
}

export function PricingPageView({
  locale,
  contentOverride,
}: {
  locale: Locale;
  contentOverride?: CmsPricingContentOverride;
}) {
  const baseSiteCopy = getV0SiteCopy(locale);
  const siteCopy = { ...baseSiteCopy, pricing: mergePricingCopy(baseSiteCopy.pricing, contentOverride) };
  const seoMessages = getLocaleMessages(locale);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: seoMessages.pricing.seo.title,
    description: seoMessages.pricing.seo.description,
    url: absoluteUrl(localizePath(locale, seoMessages.pricing.seo.path)),
    inLanguage: seoMessages.htmlLang,
  };

  return (
    <SmoothScroll>
      <LandingShell locale={locale}>
        <StructuredData data={structuredData} />

        <section className="v0-section pb-10 pt-10 md:pt-14 lg:pt-18">
          <div className="mx-auto grid w-full max-w-6xl gap-8">
            <Reveal eager className="mx-auto max-w-4xl space-y-5 text-center">
              <div className="inline-flex items-center rounded-full border border-zinc-800 bg-zinc-900/80 px-4 py-2 text-sm text-zinc-300">
                {siteCopy.pricing.badge}
              </div>
              <h1 className="text-pretty text-5xl font-bold tracking-tight text-white sm:text-6xl" style={{ fontFamily: "var(--font-cal-sans), sans-serif" }}>
                {siteCopy.pricing.title}
              </h1>
              <p className="text-lg leading-8 text-zinc-400">{siteCopy.pricing.description}</p>
            </Reveal>

            <PricingPlans locale={locale} content={siteCopy.pricing} />
          </div>
        </section>

        <section className="v0-section pt-2">
          <Reveal>
            <AlternatingStorySection
              eyebrow={alternatingSectionCopy[locale].pricing.eyebrow}
              title={alternatingSectionCopy[locale].pricing.title}
              description={alternatingSectionCopy[locale].pricing.description}
              items={alternatingSectionCopy[locale].pricing.items}
            />
          </Reveal>
        </section>

        <section id="faq" className="v0-section pt-2">
          <div className="mx-auto grid w-full max-w-6xl gap-6">
            <Reveal>
              <SectionHeading eyebrow="FAQ" title={siteCopy.pricing.faqTitle} description={siteCopy.pricing.faqDescription} />
            </Reveal>
            <div className="grid gap-4 lg:grid-cols-3">
              {siteCopy.pricing.faq.map((item) => (
                <Reveal key={item.question}>
                  <article className="rounded-[28px] border border-zinc-800 bg-zinc-900/70 p-5 backdrop-blur-xl">
                    <h3 className="text-lg font-semibold text-white">{item.question}</h3>
                    <p className="mt-3 text-sm leading-7 text-zinc-400">{item.answer}</p>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="v0-section pb-10 pt-2 md:pb-16">
          <Reveal className="mx-auto max-w-5xl rounded-[36px] border border-zinc-800 bg-zinc-900/80 px-6 py-10 text-center shadow-[0_40px_120px_-72px_rgba(0,0,0,0.72)] backdrop-blur-2xl lg:px-8 lg:py-12">
            <h2 className="text-pretty text-4xl font-bold tracking-tight text-white sm:text-5xl" style={{ fontFamily: "var(--font-cal-sans), sans-serif" }}>
              {siteCopy.pricing.finalTitle}
            </h2>
            <p className="mx-auto mt-4 max-w-3xl text-lg leading-8 text-zinc-400">{siteCopy.pricing.finalDescription}</p>
            <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link href={localizePath(locale, "/register")} className="v0-btn v0-btn-primary v0-shimmer px-8 py-3 text-base">
                {marketingLocaleCopy[locale].createAccount}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href={localizePath(locale, "/workspace")} className="v0-btn v0-btn-secondary px-8 py-3 text-base">
                {marketingLocaleCopy[locale].openWorkspace}
              </Link>
            </div>
          </Reveal>
        </section>
      </LandingShell>
    </SmoothScroll>
  );
}

export async function WorkspaceHomePageView({ locale }: { locale: Locale }) {
  const siteCopy = getV0SiteCopy(locale);
  const seoMessages = getLocaleMessages(locale);
  /**
   * 工作台首页顶部的标题、Hero 和快速开始文案都不依赖工具目录接口。
   *
   * 将工具卡片区域拆成 Suspense 异步段后，页面能更快显示框架内容，
   * 再在后台补齐工具列表，减少“头部先出来、主体一直空白”的体感问题。
   */
  const toolsPromise = fetchTools(locale);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: seoMessages.workspaceHome.seo.title,
    description: seoMessages.workspaceHome.seo.description,
    url: absoluteUrl(localizePath(locale, seoMessages.workspaceHome.seo.path)),
    inLanguage: seoMessages.htmlLang,
  };

  return (
    <WorkbenchShell locale={locale}>
      <StructuredData data={structuredData} />

      <section className="v0-section pt-8 md:pt-10">
        <div className="mx-auto grid w-full max-w-6xl gap-8">
          <Reveal eager className="max-w-4xl space-y-5">
            <div className="inline-flex items-center rounded-full border border-zinc-800 bg-zinc-900/80 px-4 py-2 text-sm text-zinc-300">
              {siteCopy.workspace.badge}
            </div>
            <h1 className="max-w-[860px] text-pretty text-5xl font-bold tracking-tight text-white sm:text-6xl" style={{ fontFamily: "var(--font-cal-sans), sans-serif" }}>
              {siteCopy.workspace.title}
            </h1>
            <p className="max-w-[760px] text-lg leading-8 text-zinc-400">{siteCopy.workspace.description}</p>
            <div className="flex flex-wrap gap-3">
              <Link href={resolveWorkspaceEntryHref(locale, siteCopy.workspace.primaryCta.href)} className="v0-btn v0-btn-primary v0-shimmer">
                {siteCopy.workspace.primaryCta.label}
              </Link>
              <Link href={resolveLocalizedHref(locale, siteCopy.workspace.secondaryCta.href)} className="v0-btn v0-btn-secondary">
                {siteCopy.workspace.secondaryCta.label}
              </Link>
            </div>
          </Reveal>

          <WorkspaceHeroStage locale={locale} />
        </div>
      </section>

      <section className="v0-section pt-2">
        <div className="mx-auto grid w-full max-w-6xl gap-6">
          <Reveal>
            <SectionHeading eyebrow="Modes" title={marketingLocaleCopy[locale].modeHeadingTitle} description={siteCopy.workspace.quickStartDescription} />
          </Reveal>
          <Suspense fallback={<ToolCardsFallbackGrid />}>
            <WorkspaceToolCardsSection locale={locale} toolsPromise={toolsPromise} />
          </Suspense>
        </div>
      </section>

      <section className="v0-section pt-2">
        <div className="mx-auto grid w-full max-w-6xl gap-5 lg:grid-cols-[0.95fr_1.05fr]">
          <Reveal className="rounded-[32px] border border-zinc-800 bg-zinc-900/80 p-6 shadow-[0_30px_100px_-64px_rgba(0,0,0,0.68)] backdrop-blur-2xl lg:p-7">
            <SectionHeading eyebrow="Quick start" title={siteCopy.workspace.quickStartTitle} description={siteCopy.workspace.quickStartDescription} />
          </Reveal>
          <div className="grid gap-4">
            {siteCopy.workspace.quickSteps.map((step, index) => (
              <Reveal key={step}>
                <div className="rounded-[28px] border border-zinc-800 bg-zinc-900/70 p-5 backdrop-blur-xl">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">0{index + 1}</p>
                  <p className="mt-3 text-base leading-7 text-zinc-300">{step}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="v0-section pt-2">
        <Reveal>
          <AlternatingStorySection
            eyebrow={alternatingSectionCopy[locale].workspace.eyebrow}
            title={alternatingSectionCopy[locale].workspace.title}
            description={alternatingSectionCopy[locale].workspace.description}
            items={alternatingSectionCopy[locale].workspace.items}
          />
        </Reveal>
      </section>

      <section className="v0-section pb-8 pt-2">
        <div className="mx-auto grid w-full max-w-6xl gap-6">
          <Reveal>
            <SectionHeading eyebrow="Examples" title={siteCopy.workspace.examplesTitle} description={siteCopy.workspace.examplesDescription} />
          </Reveal>
          <div className="grid gap-5 md:grid-cols-3">
            {siteCopy.workspace.examples.map((item, index) => (
              <Reveal key={item.title}>
                <ExampleCard item={item} imageIndex={index + 2} />
              </Reveal>
            ))}
          </div>
          <Reveal className="rounded-[34px] border border-zinc-800 bg-zinc-900/80 px-6 py-8 shadow-[0_30px_100px_-64px_rgba(0,0,0,0.7)] backdrop-blur-2xl lg:px-7">
            <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
              <div className="space-y-3">
                <p className="v0-eyebrow">Ready to work</p>
                <h2 className="max-w-[760px] text-pretty text-4xl font-semibold leading-[0.98] tracking-[-0.05em] text-white sm:text-[3.1rem]" style={{ fontFamily: "var(--font-cal-sans), sans-serif" }}>
                  {siteCopy.workspace.finalTitle}
                </h2>
                <p className="max-w-[760px] text-base leading-8 text-zinc-400">{siteCopy.workspace.finalDescription}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href={resolveWorkspaceEntryHref(locale, siteCopy.workspace.primaryCta.href)} className="v0-btn v0-btn-primary v0-shimmer">
                  {siteCopy.workspace.primaryCta.label}
                </Link>
                <Link href={resolveLocalizedHref(locale, siteCopy.workspace.secondaryCta.href)} className="v0-btn v0-btn-secondary">
                  {siteCopy.workspace.secondaryCta.label}
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </WorkbenchShell>
  );
}

export async function ToolsDirectoryPageView({
  locale,
}: {
  locale: Locale;
}) {
  return <WorkspaceHomePageView locale={locale} />;
}

export async function ToolLandingPageView({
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

  if (!marketingEntry || !toolCopy) {
    notFound();
  }

  const toolTitle = contentOverride?.title ?? toolCopy.title;
  const toolEyebrow = contentOverride?.eyebrow ?? toolCopy.eyebrow;
  const toolFaq = contentOverride?.faq ?? toolCopy.faq;
  const executeHint = contentOverride?.executeHint ?? toolDetailLocaleCopy[locale].executeHint;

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

      <section className="v0-workspace-section pb-2 pt-4 md:pt-5">
        <div className="mx-auto grid w-full max-w-6xl gap-2">
          <Link href={localizePath(locale, "/tools")} className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-500">
            <span>{seoMessages.common.toolsBreadcrumb}</span>
            <span>/</span>
            <span>{toolTitle}</span>
          </Link>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-3xl font-semibold tracking-[-0.04em] text-white sm:text-[2.6rem]" style={{ fontFamily: "var(--font-cal-sans), sans-serif" }}>
              {toolTitle}
            </h1>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/54">
              {toolEyebrow}
            </span>
          </div>
          <p className="max-w-3xl text-sm leading-7 text-zinc-400">{executeHint}</p>
          {/**
           * 工具详情页在 V1 仅承担 SEO 与能力说明职责；
           * 真实执行统一导流到 `/workspace?tool={slug}`，确保所有工具都在同一个工作台内运行。
           */}
          <div className="flex flex-wrap gap-3">
            <Link
              data-testid="tool-to-workspace-cta"
              href={buildWorkspaceToolHref(locale, slug)}
              className="v0-btn v0-btn-primary v0-shimmer"
            >
              {toolDetailLocaleCopy[locale].openInWorkspaceLabel}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href={localizePath(locale, "/tools")} className="v0-btn v0-btn-secondary">
              {toolDetailLocaleCopy[locale].browseAllToolsLabel}
            </Link>
          </div>
        </div>
      </section>

      <section className="v0-workspace-section pb-8 pt-5">
        <div className="mx-auto grid w-full max-w-6xl gap-4">
          <Reveal>
            <h2 className="text-2xl font-semibold tracking-[-0.03em] text-white">{marketingLocaleCopy[locale].faqTitle}</h2>
          </Reveal>
          <div className="grid gap-4">
            {toolFaq.map((item) => (
              <Reveal key={item.question}>
                <article className="rounded-[24px] border border-zinc-800 bg-zinc-900/70 p-5 backdrop-blur-xl">
                  <h3 className="text-base font-semibold text-white">{item.question}</h3>
                  <p className="mt-3 text-sm leading-7 text-zinc-400">{item.answer}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </WorkbenchShell>
  );
}

export function AuthPageView({ locale, mode }: { locale: Locale; mode: "login" | "register" }) {
  const content = getLocaleMessages(locale).auth[mode];
  const authCopy = getV0SiteCopy(locale).auth[mode];

  return (
    <LandingShell locale={locale}>
      <section className="v0-section pb-10 pt-10 md:pt-14 lg:pt-18">
        {/**
         * 登录/注册页采用“标准登录框”风格：
         * 1. 卡片宽度进一步收敛到约 460px，贴近常见 SaaS 认证页的单栏比例；
         * 2. 标题层级从“营销主标题”降级为“表单标题”，减少视觉压迫感并突出输入操作；
         * 3. 卡片圆角与切换区样式统一为中等强度，避免视觉元素过度抢占注意力。
         */}
        <div className="mx-auto w-full max-w-[460px]">
          <Reveal eager className="rounded-[24px] border border-zinc-800 bg-zinc-900/80 p-5 shadow-[0_34px_100px_-68px_rgba(0,0,0,0.75)] backdrop-blur-2xl sm:p-6">
            <p className="v0-eyebrow">{authCopy.badge}</p>
            <h1 className="mt-3 text-pretty text-[1.85rem] font-semibold leading-[1.1] tracking-[-0.03em] text-white sm:text-[2.05rem]" style={{ fontFamily: "var(--font-cal-sans), sans-serif" }}>
              {authCopy.title}
            </h1>
            <p className="mt-3 text-sm leading-6 text-zinc-400">{authCopy.description}</p>

            <div className="v0-divider my-5" />

            <AuthForm mode={mode} locale={locale} copy={content.form} />

            <div className="mt-5 flex min-h-[50px] items-center justify-between gap-3 rounded-[14px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] px-4 py-3 text-sm text-[color:var(--v0-text-2)]">
              <span>{content.switchPrompt}</span>
              <Link href={localizePath(locale, content.switchCta.href)} className="font-semibold text-[color:var(--v0-text)] transition-opacity hover:opacity-80">
                {content.switchCta.label}
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </LandingShell>
  );
}
