import Link from "next/link";

import { v0Gallery } from "@/config/tool-media";
import { localizePath } from "@/lib/i18n";
import type { Locale } from "@/types/marketing";

import { LandingShell } from "../layout/landing-shell";
import { AlternatingStorySection, type AlternatingStoryItem } from "./alternating-story-section";

interface BlogEntry {
  date: string;
  title: string;
  summary: string;
  slug?: string;
}

const blogsStoryCopy: Record<
  Locale,
  {
    eyebrow: string;
    title: string;
    description: string;
    items: AlternatingStoryItem[];
  }
> = {
  en: {
    eyebrow: "Update Focus",
    title: "Readable product stories, not changelog noise",
    description:
      "Each update paragraph highlights what changed, why it matters, and where users should expect impact.",
    items: [
      {
        id: "blogs-story-1",
        badge: "UX",
        title: "Navigation and information architecture updates",
        description:
          "We continuously refine primary navigation so users can reach features, tools, and support resources with less friction.",
        image: { src: v0Gallery[1].src, alt: v0Gallery[1].alt },
      },
      {
        id: "blogs-story-2",
        badge: "Quality",
        title: "Output consistency and execution reliability",
        description:
          "Model routing, fallback behavior, and visual quality updates are summarized in plain language for faster team alignment.",
        image: { src: v0Gallery[3].src, alt: v0Gallery[3].alt },
      },
    ],
  },
  "zh-CN": {
    eyebrow: "更新重点",
    title: "用可读段落讲清楚变化，而不是堆日志",
    description:
      "每条更新都聚焦“改了什么、影响什么、用户应关注什么”，帮助团队更快同步而不是逐条翻记录。",
    items: [
      {
        id: "blogs-story-1",
        badge: "体验",
        title: "导航与信息架构持续优化",
        description:
          "我们会持续优化首页主导航，让用户更快到达功能、工具和资源入口，减少跳转与理解成本。",
        image: { src: v0Gallery[1].src, alt: v0Gallery[1].alt },
      },
      {
        id: "blogs-story-2",
        badge: "质量",
        title: "结果一致性与执行稳定性说明",
        description:
          "模型路由、回退策略和效果质量的调整，会用易懂方式归纳，方便业务和产品同步判断。",
        image: { src: v0Gallery[3].src, alt: v0Gallery[3].alt },
      },
    ],
  },
  fr: {
    eyebrow: "Mises à jour",
    title: "Des récits produit lisibles, pas du bruit de changelog",
    description:
      "Chaque paragraphe explique ce qui a changé, pourquoi c’est important et où les utilisateurs doivent s’attendre à un impact.",
    items: [
      {
        id: "blogs-story-1",
        badge: "UX",
        title: "Mises à jour de la navigation et de l’architecture de l’information",
        description:
          "Nous affinons en continu la navigation principale pour accéder plus vite aux fonctionnalités, outils et ressources d’aide.",
        image: { src: v0Gallery[1].src, alt: v0Gallery[1].alt },
      },
      {
        id: "blogs-story-2",
        badge: "Qualité",
        title: "Cohérence des résultats et fiabilité d’exécution",
        description:
          "Les évolutions de routage modèle, fallback et qualité visuelle sont résumées en langage clair pour mieux aligner les équipes.",
        image: { src: v0Gallery[3].src, alt: v0Gallery[3].alt },
      },
    ],
  },
  es: {
    eyebrow: "Enfoque de actualización",
    title: "Historias de producto legibles, no ruido de changelog",
    description:
      "Cada párrafo resume qué cambió, por qué importa y dónde los usuarios deberían esperar impacto.",
    items: [
      {
        id: "blogs-story-1",
        badge: "UX",
        title: "Actualizaciones de navegación y arquitectura de información",
        description:
          "Ajustamos continuamente la navegación principal para que los usuarios lleguen a funciones, herramientas y recursos con menos fricción.",
        image: { src: v0Gallery[1].src, alt: v0Gallery[1].alt },
      },
      {
        id: "blogs-story-2",
        badge: "Calidad",
        title: "Consistencia de resultados y fiabilidad de ejecución",
        description:
          "Los cambios en enrutamiento de modelos, fallback y calidad visual se resumen en lenguaje claro para alinear más rápido al equipo.",
        image: { src: v0Gallery[3].src, alt: v0Gallery[3].alt },
      },
    ],
  },
};

const blogsPageCopy: Record<
  Locale,
  {
    badge: string;
    title: string;
    description: string;
    featureCta: string;
    entries: BlogEntry[];
  }
> = {
  en: {
    badge: "BLOGS",
    title: "Product updates and feature notes",
    description:
      "This page collects major updates for the image workflow, including feature launches, quality improvements, and rollout notes.",
    featureCta: "View features",
    entries: [
      {
        date: "2026-03-30",
        title: "Navigation refresh: Features / Tools / Resources",
        summary:
          "Updated the top navigation hierarchy and added a dedicated Resources menu with FAQ and Blogs for faster discovery.",
      },
      {
        date: "2026-03-28",
        title: "Theme system upgrade: light and dark modes",
        summary:
          "Introduced a dual-theme token system and improved readability consistency across workspace and marketing pages.",
      },
      {
        date: "2026-03-25",
        title: "Magic Eraser precision improvements",
        summary:
          "Improved strict local removal behavior and introduced mask-based area selection for more predictable edits.",
      },
    ],
  },
  "zh-CN": {
    badge: "BLOGS",
    title: "产品更新与功能动态",
    description: "这里汇总图片工作流的核心更新，包括功能上线、质量优化和版本说明，便于快速查看最近变化。",
    featureCta: "查看功能",
    entries: [
      {
        date: "2026-03-30",
        title: "导航结构更新：功能 / 工具 / 资源",
        summary: "顶部导航按新结构重排，并新增资源下拉菜单（FAQ 与 Blogs），降低入口查找成本。",
      },
      {
        date: "2026-03-28",
        title: "主题系统升级：浅色 / 深色双主题",
        summary: "完成双主题令牌化改造，并提升工作台与营销页在浅色模式下的一致可读性。",
      },
      {
        date: "2026-03-25",
        title: "Magic Eraser 局部移除精度增强",
        summary: "强化严格局部移除策略，并补齐涂抹/框选选区能力，让结果更可控。",
      },
    ],
  },
  fr: {
    badge: "BLOGS",
    title: "Mises à jour produit et notes de fonctionnalités",
    description:
      "Cette page regroupe les principales évolutions du workflow image, y compris les lancements, améliorations de qualité et notes de déploiement.",
    featureCta: "Voir les fonctionnalités",
    entries: [
      {
        date: "2026-03-30",
        title: "Refonte de la navigation : Fonctionnalités / Outils / Ressources",
        summary:
          "La hiérarchie de navigation a été mise à jour et un menu Ressources dédié (FAQ et Blogs) a été ajouté.",
      },
      {
        date: "2026-03-28",
        title: "Mise à niveau des thèmes : clair et sombre",
        summary:
          "Mise en place d’un système de tokens pour deux thèmes avec une meilleure lisibilité sur les pages marketing et workspace.",
      },
      {
        date: "2026-03-25",
        title: "Améliorations de précision pour Magic Eraser",
        summary:
          "Comportement de suppression locale renforcé et ajout de la sélection par masque pour des retouches plus prévisibles.",
      },
    ],
  },
  es: {
    badge: "BLOGS",
    title: "Actualizaciones de producto y notas de funciones",
    description:
      "Esta página reúne las principales actualizaciones del flujo de imagen, incluidos lanzamientos, mejoras de calidad y notas de despliegue.",
    featureCta: "Ver funciones",
    entries: [
      {
        date: "2026-03-30",
        title: "Actualización de navegación: Funciones / Herramientas / Recursos",
        summary:
          "Se reorganizó la jerarquía de navegación superior y se añadió un menú de Recursos con FAQ y Blogs.",
      },
      {
        date: "2026-03-28",
        title: "Actualización del sistema de temas: claro y oscuro",
        summary:
          "Se introdujo un sistema de tokens de doble tema y se mejoró la legibilidad entre workspace y páginas de marketing.",
      },
      {
        date: "2026-03-25",
        title: "Mejoras de precisión en Magic Eraser",
        summary:
          "Se mejoró la eliminación local estricta y se añadió selección por máscara para resultados más controlables.",
      },
    ],
  },
};

/**
 * Blogs 页面用于承接“资源”一级导航下的二级入口。
 *
 * 设计约束：
 * 1. 页面保持轻量展示，不引入新的后端接口，先保证导航链路完整可访问。
 * 2. 内容以“更新摘要”形式呈现，避免用户点击后遇到空页或 404。
 * 3. 提供回到功能区的直达入口，维持首页信息架构闭环。
 */
export interface BlogsPageContentOverride {
  badge: string;
  title: string;
  description: string;
  featureCta: string;
  entries: BlogEntry[];
}

export function BlogsPageView({ locale, contentOverride }: { locale: Locale; contentOverride?: BlogsPageContentOverride }) {
  const copy = contentOverride ?? blogsPageCopy[locale];
  const storyCopy = blogsStoryCopy[locale];

  return (
    <LandingShell locale={locale}>
      <section className="v0-section pb-10 pt-10 md:pt-14 lg:pt-18">
        <div className="mx-auto grid w-full max-w-6xl gap-6">
          <div className="rounded-[32px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-strong)] p-6 shadow-[var(--v0-shadow)] backdrop-blur-xl">
            <p className="v0-eyebrow">{copy.badge}</p>
            <h1
              className="mt-4 text-pretty text-4xl font-semibold leading-[0.98] tracking-[-0.055em] text-[color:var(--v0-text)] sm:text-[3rem]"
              style={{ fontFamily: "var(--font-cal-sans), sans-serif" }}
            >
              {copy.title}
            </h1>
            <p className="mt-4 max-w-3xl text-base leading-8 text-[color:var(--v0-text-2)]">{copy.description}</p>
            <div className="mt-6">
              <Link href={localizePath(locale, "/#features")} className="v0-btn v0-btn-secondary">
                {copy.featureCta}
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
            {copy.entries.map((entry) => (
              <article
                key={entry.slug ?? `${entry.date}-${entry.title}`}
                className="rounded-[24px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] p-5 shadow-[var(--v0-shadow)] backdrop-blur-xl"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--v0-text-3)]">{entry.date}</p>
                {entry.slug ? (
                  <h2 className="mt-2 text-xl font-semibold tracking-[-0.03em] text-[color:var(--v0-text)]">
                    <Link href={localizePath(locale, `/blogs/${entry.slug}`)} className="hover:underline">
                      {entry.title}
                    </Link>
                  </h2>
                ) : (
                  <h2 className="mt-2 text-xl font-semibold tracking-[-0.03em] text-[color:var(--v0-text)]">{entry.title}</h2>
                )}
                <p className="mt-3 text-sm leading-7 text-[color:var(--v0-text-2)]">{entry.summary}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </LandingShell>
  );
}
