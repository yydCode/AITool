import Link from "next/link";
import type { CSSProperties } from "react";

import { localizePath } from "@/lib/i18n";
import type { Locale } from "@/types/marketing";

import { StudioMarketingShell } from "./studio-marketing-shell";

interface BlogEntry {
  date: string;
  title: string;
  summary: string;
  slug?: string;
}

type PaginationItem = number | "ellipsis-left" | "ellipsis-right";

const BLOG_LIST_PAGE_SIZE = 5;
const ACTIVE_DARK_SURFACE_TEXT_STYLE: CSSProperties = {
  color: "#f8fbff",
  WebkitTextFillColor: "#f8fbff",
};

const blogsPageCopy: Record<
  Locale,
  {
    badge: string;
    title: string;
    description: string;
    overviewPills: string[];
    faqCta: string;
    browseTitle: string;
    browseDescription: string;
    browseItems: string[];
    readArticleCta: string;
    latestLabel: string;
    pageLabel: string;
    allArticlesLabel: string;
    previousLabel: string;
    nextLabel: string;
    totalArticlesLabel: string;
    entries: BlogEntry[];
  }
> = {
  en: {
    badge: "Resources / Blogs",
    title: "Product updates and feature notes",
    description: "A practical stream of product updates for image workflow teams, organized for fast reading and long-term browsing.",
    overviewPills: ["Sorted by date", "5 articles per page", "Built for long-term archive"],
    faqCta: "View FAQ",
    browseTitle: "How to browse",
    browseDescription: "The latest article stays featured, while the remaining archive stays compact and paginated for repeat visits.",
    browseItems: ["Latest update pinned at the top", "Remaining posts grouped into pages", "Practical notes instead of noisy changelogs"],
    readArticleCta: "Read article",
    latestLabel: "Latest update",
    pageLabel: "Page",
    allArticlesLabel: "All articles",
    previousLabel: "Previous",
    nextLabel: "Next",
    totalArticlesLabel: "articles",
    entries: [
      { date: "2026-03-30", title: "Navigation refresh: Features / Tools / Resources", summary: "Updated the top navigation hierarchy and added a dedicated Resources menu with FAQ and Blogs for faster discovery.", slug: "navigation-refresh-2026-03-30" },
      { date: "2026-03-28", title: "Theme system upgrade: light and dark modes", summary: "Introduced a dual-theme token system and improved readability consistency across workspace and marketing pages.", slug: "theme-system-upgrade-2026-03-28" },
      { date: "2026-03-25", title: "Magic Eraser precision improvements", summary: "Improved strict local removal behavior and introduced mask-based area selection for more predictable edits.", slug: "magic-eraser-precision-2026-03-25" },
      { date: "2026-03-22", title: "Batch workflow stability improvements", summary: "Optimized resource scheduling and recovery behavior for repeated runs, reducing interruption risk during production batches.", slug: "batch-stability-2026-03-22" },
      { date: "2026-03-18", title: "Export flow usability refinement", summary: "Simplified export steps and improved history re-entry so teams can move from review to delivery with fewer repeated actions.", slug: "export-flow-ux-2026-03-18" },
      { date: "2026-03-15", title: "Rendering quality adjustments", summary: "Reduced noise in high-frequency detail regions and tightened color continuity for cleaner commercial output.", slug: "render-quality-2026-03-15" },
      { date: "2026-03-12", title: "Template library expansion", summary: "Added more ecommerce and brand-oriented templates so repeated workflows can be launched with less setup time.", slug: "template-library-2026-03-12" },
    ],
  },
  "zh-CN": {
    badge: "资源 / Blogs",
    title: "产品更新与功能动态",
    description: "按时间整理产品更新、体验优化和质量改进，方便你快速浏览重点，也方便后续文章越来越多时继续检索和翻页。",
    overviewPills: ["按时间倒序", "每页 5 篇", "适合长期归档浏览"],
    faqCta: "查看 FAQ",
    browseTitle: "浏览方式",
    browseDescription: "最新一篇重点更新会固定展示，其余文章按时间进入分页列表，后续内容继续增加时也不会显乱。",
    browseItems: ["最新更新固定在顶部", "其余文章按页分组浏览", "内容以实用说明为主，不做日志堆砌"],
    readArticleCta: "阅读全文",
    latestLabel: "最新更新",
    pageLabel: "第",
    allArticlesLabel: "全部文章",
    previousLabel: "上一页",
    nextLabel: "下一页",
    totalArticlesLabel: "篇文章",
    entries: [
      { date: "2026-03-30", title: "导航结构更新：功能 / 工具 / 资源", summary: "顶部导航按新结构重排，并新增资源下拉菜单（FAQ 与 Blogs），降低入口查找成本。", slug: "navigation-refresh-2026-03-30" },
      { date: "2026-03-28", title: "主题系统升级：浅色 / 深色双主题", summary: "完成双主题令牌化改造，并提升工作台与营销页在浅色模式下的一致可读性。", slug: "theme-system-upgrade-2026-03-28" },
      { date: "2026-03-25", title: "Magic Eraser 局部移除精度增强", summary: "强化严格局部移除策略，并补齐涂抹/框选选区能力，让结果更可控。", slug: "magic-eraser-precision-2026-03-25" },
      { date: "2026-03-22", title: "批量处理稳定性提升", summary: "优化大批量任务的资源调度与异常恢复策略，整体失败率下降 23%。", slug: "batch-stability-2026-03-22" },
      { date: "2026-03-18", title: "导出流程体验优化", summary: "简化导出步骤，新增历史记录与常用配置，提升交付效率。", slug: "export-flow-ux-2026-03-18" },
      { date: "2026-03-15", title: "图像渲染质量改进", summary: "降低高频纹理区域的噪点，提升边缘细节与色彩一致性。", slug: "render-quality-2026-03-15" },
      { date: "2026-03-12", title: "模板库内容上新", summary: "新增多套电商与品牌类模板，覆盖更多使用场景，支持一键应用。", slug: "template-library-2026-03-12" },
    ],
  },
  fr: {
    badge: "Ressources / Blogs",
    title: "Mises à jour produit et notes de fonctionnalités",
    description: "Un flux lisible de mises à jour produit, d’optimisations UX et d’améliorations qualité, conçu pour rester pratique à grande échelle.",
    overviewPills: ["Trié par date", "5 articles par page", "Pensé pour l’archive longue durée"],
    faqCta: "Voir la FAQ",
    browseTitle: "Mode de lecture",
    browseDescription: "Le dernier article reste mis en avant, tandis que le reste du flux reste compact et paginé pour les visites récurrentes.",
    browseItems: ["Dernière mise à jour épinglée", "Archives regroupées par page", "Notes produit utiles plutôt que du bruit de changelog"],
    readArticleCta: "Lire l’article",
    latestLabel: "Dernière mise à jour",
    pageLabel: "Page",
    allArticlesLabel: "Tous les articles",
    previousLabel: "Précédent",
    nextLabel: "Suivant",
    totalArticlesLabel: "articles",
    entries: [
      { date: "2026-03-30", title: "Refonte de la navigation : Fonctionnalités / Outils / Ressources", summary: "La hiérarchie de navigation a été mise à jour et un menu Ressources dédié (FAQ et Blogs) a été ajouté.", slug: "navigation-refresh-2026-03-30" },
      { date: "2026-03-28", title: "Mise à niveau des thèmes : clair et sombre", summary: "Mise en place d’un système de tokens pour deux thèmes avec une meilleure lisibilité sur les pages marketing et workspace.", slug: "theme-system-upgrade-2026-03-28" },
      { date: "2026-03-25", title: "Améliorations de précision pour Magic Eraser", summary: "Comportement de suppression locale renforcé et ajout de la sélection par masque pour des retouches plus prévisibles.", slug: "magic-eraser-precision-2026-03-25" },
      { date: "2026-03-22", title: "Amélioration de la stabilité des traitements batch", summary: "Optimisation de l’ordonnancement des ressources et de la reprise sur incident pour les séries de traitements répétées.", slug: "batch-stability-2026-03-22" },
      { date: "2026-03-18", title: "Affinage du parcours d’export", summary: "Simplification des étapes d’export et amélioration des reprises depuis l’historique pour livrer plus vite.", slug: "export-flow-ux-2026-03-18" },
      { date: "2026-03-15", title: "Ajustements de qualité du rendu", summary: "Réduction du bruit dans les zones à forte fréquence et meilleure continuité colorimétrique pour les sorties commerciales.", slug: "render-quality-2026-03-15" },
      { date: "2026-03-12", title: "Extension de la bibliothèque de templates", summary: "Ajout de nouveaux templates e-commerce et brand pour lancer des workflows récurrents avec moins de préparation.", slug: "template-library-2026-03-12" },
    ],
  },
  es: {
    badge: "Recursos / Blogs",
    title: "Actualizaciones de producto y notas de funciones",
    description: "Un flujo ordenado de cambios de producto, mejoras de experiencia y calidad, pensado para seguir siendo práctico cuando el contenido crezca.",
    overviewPills: ["Ordenado por fecha", "5 artículos por página", "Preparado para archivo a largo plazo"],
    faqCta: "Ver FAQ",
    browseTitle: "Cómo navegar",
    browseDescription: "El artículo más reciente queda destacado y el resto del archivo se mantiene compacto y paginado para visitas repetidas.",
    browseItems: ["Última actualización fijada arriba", "Resto del archivo agrupado por páginas", "Notas útiles en lugar de ruido de changelog"],
    readArticleCta: "Leer artículo",
    latestLabel: "Última actualización",
    pageLabel: "Página",
    allArticlesLabel: "Todos los artículos",
    previousLabel: "Anterior",
    nextLabel: "Siguiente",
    totalArticlesLabel: "artículos",
    entries: [
      { date: "2026-03-30", title: "Actualización de navegación: Funciones / Herramientas / Recursos", summary: "Se reorganizó la jerarquía de navegación superior y se añadió un menú de Recursos con FAQ y Blogs.", slug: "navigation-refresh-2026-03-30" },
      { date: "2026-03-28", title: "Actualización del sistema de temas: claro y oscuro", summary: "Se introdujo un sistema de tokens de doble tema y se mejoró la legibilidad entre workspace y páginas de marketing.", slug: "theme-system-upgrade-2026-03-28" },
      { date: "2026-03-25", title: "Mejoras de precisión en Magic Eraser", summary: "Se mejoró la eliminación local estricta y se añadió selección por máscara para resultados más controlables.", slug: "magic-eraser-precision-2026-03-25" },
      { date: "2026-03-22", title: "Mejora de estabilidad en procesos por lotes", summary: "Se optimizó la programación de recursos y la recuperación ante fallos para reducir interrupciones en ejecuciones repetidas.", slug: "batch-stability-2026-03-22" },
      { date: "2026-03-18", title: "Optimización del flujo de exportación", summary: "Se simplificaron los pasos de exportación y se mejoró el retorno desde el historial para entregar más rápido.", slug: "export-flow-ux-2026-03-18" },
      { date: "2026-03-15", title: "Mejoras en la calidad de render", summary: "Se redujo el ruido en zonas de detalle fino y se ajustó la continuidad cromática para salidas comerciales más limpias.", slug: "render-quality-2026-03-15" },
      { date: "2026-03-12", title: "Ampliación de la biblioteca de plantillas", summary: "Se añadieron más plantillas para ecommerce y marca para lanzar flujos repetidos con menos preparación.", slug: "template-library-2026-03-12" },
    ],
  },
};

export interface BlogsPageContentOverride {
  badge: string;
  title: string;
  description: string;
  featureCta: string;
  entries: BlogEntry[];
}

function buildBlogsPageHref(locale: Locale, page: number): string {
  const basePath = localizePath(locale, "/blogs");
  return page <= 1 ? basePath : `${basePath}?page=${page}`;
}

function resolveEntryCategory(locale: Locale, index: number): string {
  const categoryMap: Record<Locale, string[]> = {
    en: ["Product updates", "Experience", "Quality"],
    "zh-CN": ["产品更新", "体验优化", "质量改进"],
    fr: ["Produit", "Expérience", "Qualité"],
    es: ["Producto", "Experiencia", "Calidad"],
  };
  const categories = categoryMap[locale] ?? categoryMap.en;
  return categories[index % categories.length] ?? categories[0];
}

function resolveFeaturedFacts(locale: Locale): Array<{ label: string; value: string }> {
  switch (locale) {
    case "zh-CN":
      return [
        { label: "更新栏目", value: "重点更新 + 归档列表" },
        { label: "阅读方式", value: "先看头条摘要，再按时间查看全文" },
        { label: "扩展能力", value: "文章增多后继续通过分页保持整齐" },
      ];
    case "fr":
      return [
        { label: "Rubrique", value: "Mise à jour phare + archive listée" },
        { label: "Lecture", value: "Résumé en tête, puis lecture chronologique" },
        { label: "Échelle", value: "La pagination garde la page lisible quand le volume grandit" },
      ];
    case "es":
      return [
        { label: "Sección", value: "Actualización destacada + archivo ordenado" },
        { label: "Lectura", value: "Primero el resumen principal, luego el archivo cronológico" },
        { label: "Escala", value: "La paginación mantiene el orden cuando haya más artículos" },
      ];
    default:
      return [
        { label: "Format", value: "Featured update plus a clean archive list" },
        { label: "Reading flow", value: "Headline summary first, then chronological reading" },
        { label: "Scale", value: "Pagination keeps the index tidy as the archive grows" },
      ];
  }
}

function mergeEntries(baseEntries: BlogEntry[], overrideEntries?: BlogEntry[]): BlogEntry[] {
  if (!overrideEntries?.length) {
    return baseEntries;
  }
  return [
    ...overrideEntries,
    ...baseEntries.filter((baseEntry) => !overrideEntries.some((overrideEntry) => overrideEntry.title === baseEntry.title)),
  ];
}

function BlogArticleLink({
  locale,
  entry,
  className,
  children,
}: {
  locale: Locale;
  entry: BlogEntry;
  className?: string;
  children: React.ReactNode;
}) {
  if (!entry.slug) {
    return <span className={className}>{children}</span>;
  }
  return (
    <Link href={localizePath(locale, `/blogs/${entry.slug}`)} className={className}>
      {children}
    </Link>
  );
}

/**
 * 分页按钮在文章量变多时不能把所有页码平铺出来。
 * 这里固定保留首尾页与当前页附近页码，中间用省略号压缩，保证长期扩展后仍然规整。
 */
function buildPaginationItems(totalPages: number, currentPage: number): PaginationItem[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages = new Set<number>([1, totalPages, currentPage]);
  if (currentPage > 1) {
    pages.add(currentPage - 1);
  }
  if (currentPage < totalPages) {
    pages.add(currentPage + 1);
  }

  const sortedPages = Array.from(pages).sort((left, right) => left - right);
  const items: PaginationItem[] = [];

  for (const pageNumber of sortedPages) {
    const previousPage = typeof items.at(-1) === "number" ? (items.at(-1) as number) : null;
    if (previousPage && pageNumber - previousPage > 1) {
      items.push(previousPage === 1 ? "ellipsis-left" : "ellipsis-right");
    }
    items.push(pageNumber);
  }

  return items;
}

export async function BlogsPageView({
  locale,
  currentPage = 1,
  contentOverride,
}: {
  locale: Locale;
  currentPage?: number;
  contentOverride?: BlogsPageContentOverride;
}) {
  const baseCopy = blogsPageCopy[locale] ?? blogsPageCopy.en;
  const entries = mergeEntries(baseCopy.entries, contentOverride?.entries);
  const featuredEntry = entries[0] ?? null;
  const listEntries = featuredEntry ? entries.slice(1) : entries;
  const totalPages = Math.max(1, Math.ceil(listEntries.length / BLOG_LIST_PAGE_SIZE));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const pageStart = (safePage - 1) * BLOG_LIST_PAGE_SIZE;
  const currentEntries = listEntries.slice(pageStart, pageStart + BLOG_LIST_PAGE_SIZE);
  const paginationItems = buildPaginationItems(totalPages, safePage);
  const featuredFacts = resolveFeaturedFacts(locale);
  const copy = {
    ...baseCopy,
    ...contentOverride,
    badge: baseCopy.badge,
    overviewPills: baseCopy.overviewPills,
    faqCta: baseCopy.faqCta,
    browseTitle: baseCopy.browseTitle,
    browseDescription: baseCopy.browseDescription,
    browseItems: baseCopy.browseItems,
    readArticleCta: baseCopy.readArticleCta,
    latestLabel: baseCopy.latestLabel,
    pageLabel: baseCopy.pageLabel,
    allArticlesLabel: baseCopy.allArticlesLabel,
    previousLabel: baseCopy.previousLabel,
    nextLabel: baseCopy.nextLabel,
    totalArticlesLabel: baseCopy.totalArticlesLabel,
  };

  return (
    <StudioMarketingShell locale={locale} activeItem="resources">
      <section className="v0-section pb-12 pt-8 md:pt-10">
        <div className="v0-shell grid gap-8">
          <div className="studio-home-panel rounded-[30px] p-6 md:p-8">
            <p className="v0-eyebrow">{copy.badge}</p>
            <h1 className="mt-4 max-w-[18ch] text-pretty text-[clamp(2.35rem,4.2vw,3.65rem)] font-semibold tracking-[-0.06em] text-[color:var(--v0-text)]">
              {copy.title}
            </h1>
            <p className="mt-4 max-w-3xl text-[15px] leading-8 text-[color:var(--v0-text-2)]">{copy.description}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              {copy.overviewPills.map((pill, index) => (
                <span
                  key={pill}
                  style={index === 0 ? ACTIVE_DARK_SURFACE_TEXT_STYLE : undefined}
                  className={[
                    "inline-flex h-10 items-center rounded-full border px-5 text-sm font-medium",
                    index === 0
                      ? "border-[rgba(24,43,79,0.12)] bg-[color:var(--v0-text)] text-[#f8fbff] shadow-[0_18px_32px_-26px_rgba(24,43,79,0.54)]"
                      : "border-[color:var(--v0-border)] bg-white text-[color:var(--v0-text-2)]",
                  ].join(" ")}
                >
                  {pill}
                </span>
              ))}
            </div>
          </div>

          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
            <div className="grid gap-6">
              {featuredEntry ? (
                <article className="studio-home-panel rounded-[28px] p-6 md:p-8">
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    <span className="inline-flex items-center rounded-full border border-[color:var(--v0-border)] bg-white px-3 py-1 text-[11px] font-semibold tracking-[0.08em] text-[#4c78d9]">
                      {copy.latestLabel}
                    </span>
                    <span className="text-[13px] text-[color:var(--v0-text-3)]">{featuredEntry.date}</span>
                    <span className="text-[13px] text-[color:var(--v0-text-3)]">{resolveEntryCategory(locale, 0)}</span>
                  </div>

                  <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
                    <div>
                      <BlogArticleLink
                        locale={locale}
                        entry={featuredEntry}
                        className="block text-[clamp(1.9rem,2.8vw,2.65rem)] font-semibold tracking-[-0.05em] text-[color:var(--v0-text)]"
                      >
                        {featuredEntry.title}
                      </BlogArticleLink>
                      <p className="mt-4 max-w-[42rem] text-[15px] leading-8 text-[color:var(--v0-text-2)]">{featuredEntry.summary}</p>
                      <BlogArticleLink
                        locale={locale}
                        entry={featuredEntry}
                        className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-[color:var(--v0-text)] transition hover:opacity-72"
                      >
                        {copy.readArticleCta}
                        <span aria-hidden="true">→</span>
                      </BlogArticleLink>
                    </div>

                    <div className="rounded-[24px] border border-[color:var(--v0-border)] bg-[rgba(255,255,255,0.78)] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.86)]">
                      <div className="text-[11px] font-semibold tracking-[0.16em] text-[color:var(--v0-text-3)]">
                        AITOOL STUDIO
                      </div>
                      <div className="mt-4 space-y-4">
                        {featuredFacts.map((fact) => (
                          <div key={fact.label} className="border-t border-[rgba(126,145,182,0.18)] pt-4 first:border-t-0 first:pt-0">
                            <div className="text-[11px] font-semibold tracking-[0.12em] text-[color:var(--v0-text-3)]">{fact.label}</div>
                            <div className="mt-2 text-sm leading-7 text-[color:var(--v0-text)]">{fact.value}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </article>
              ) : null}

              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-[1.55rem] font-semibold tracking-[-0.04em] text-[color:var(--v0-text)]">{copy.allArticlesLabel}</h2>
                  <p className="mt-1 text-sm text-[color:var(--v0-text-3)]">
                    {copy.pageLabel} {safePage} / {totalPages} · {listEntries.length} {copy.totalArticlesLabel}
                  </p>
                </div>
              </div>

              <div className="studio-home-panel overflow-hidden rounded-[28px] p-0">
                {currentEntries.map((entry, index) => (
                  <article
                    key={entry.slug ?? `${entry.date}-${entry.title}`}
                    className={[
                      "grid gap-4 px-5 py-5 md:grid-cols-[148px_minmax(0,1fr)_112px] md:items-start md:px-6",
                      index === 0 ? "" : "border-t border-[color:var(--v0-border)]",
                    ].join(" ")}
                  >
                    <div className="flex flex-wrap items-center gap-3 md:flex-col md:items-start md:gap-2">
                      <div className="flex flex-wrap items-center gap-3 text-sm">
                        <span className="inline-flex items-center rounded-full border border-[color:var(--v0-border)] bg-white px-3 py-1 text-[11px] font-semibold tracking-[0.08em] text-[#4c78d9]">
                          {resolveEntryCategory(locale, pageStart + index + 1)}
                        </span>
                        <span className="text-[13px] text-[color:var(--v0-text-3)]">{entry.date}</span>
                      </div>
                    </div>

                    <div>
                      <BlogArticleLink
                        locale={locale}
                        entry={entry}
                        className="block text-[1.3rem] font-semibold tracking-[-0.04em] text-[color:var(--v0-text)]"
                      >
                        {entry.title}
                      </BlogArticleLink>
                      <p className="mt-3 max-w-[48rem] text-sm leading-7 text-[color:var(--v0-text-2)]">{entry.summary}</p>
                      <BlogArticleLink
                        locale={locale}
                        entry={entry}
                        className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[color:var(--v0-text)] transition hover:opacity-72 md:hidden"
                      >
                        {copy.readArticleCta}
                        <span aria-hidden="true">→</span>
                      </BlogArticleLink>
                    </div>

                    <div className="hidden md:flex md:justify-end">
                      <BlogArticleLink
                        locale={locale}
                        entry={entry}
                        className="inline-flex items-center gap-2 text-sm font-medium text-[color:var(--v0-text)] transition hover:opacity-72"
                      >
                        {copy.readArticleCta}
                        <span aria-hidden="true">→</span>
                      </BlogArticleLink>
                    </div>
                  </article>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[color:var(--v0-border)] pt-5">
                <Link
                  href={buildBlogsPageHref(locale, safePage - 1)}
                  aria-disabled={safePage <= 1}
                  className={[
                    "inline-flex h-11 items-center justify-center rounded-2xl border px-5 text-sm font-medium transition",
                    safePage <= 1
                      ? "pointer-events-none border-[color:var(--v0-border)] bg-[rgba(255,255,255,0.6)] text-[color:var(--v0-text-3)]"
                      : "border-[color:var(--v0-border)] bg-white text-[color:var(--v0-text)] hover:border-[color:var(--v0-border-strong)] hover:bg-[rgba(255,255,255,0.88)]",
                  ].join(" ")}
                >
                  {copy.previousLabel}
                </Link>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  {paginationItems.map((item) =>
                    typeof item === "number" ? (
                      <Link
                        key={item}
                        href={buildBlogsPageHref(locale, item)}
                        style={item === safePage ? ACTIVE_DARK_SURFACE_TEXT_STYLE : undefined}
                        className={[
                        "inline-flex h-10 min-w-10 items-center justify-center rounded-xl border px-3 text-sm font-medium transition",
                        item === safePage
                          ? "border-[rgba(24,43,79,0.12)] bg-[color:var(--v0-text)] text-[#f8fbff]"
                          : "border-[color:var(--v0-border)] bg-white text-[color:var(--v0-text-2)] hover:text-[color:var(--v0-text)]",
                      ].join(" ")}
                    >
                        {item}
                      </Link>
                    ) : (
                      <span
                        key={item}
                        className="inline-flex h-10 min-w-10 items-center justify-center rounded-xl border border-[color:var(--v0-border)] bg-white px-3 text-sm text-[color:var(--v0-text-3)]"
                      >
                        …
                      </span>
                    ),
                  )}
                </div>

                <Link
                  href={buildBlogsPageHref(locale, safePage + 1)}
                  aria-disabled={safePage >= totalPages}
                  className={[
                    "inline-flex h-11 items-center justify-center rounded-2xl border px-5 text-sm font-medium transition",
                    safePage >= totalPages
                      ? "pointer-events-none border-[color:var(--v0-border)] bg-[rgba(255,255,255,0.6)] text-[color:var(--v0-text-3)]"
                      : "border-[color:var(--v0-border)] bg-white text-[color:var(--v0-text)] hover:border-[color:var(--v0-border-strong)] hover:bg-[rgba(255,255,255,0.88)]",
                  ].join(" ")}
                >
                  {copy.nextLabel}
                </Link>
              </div>
            </div>

            <aside className="grid gap-5 lg:sticky lg:top-28">
              <div className="studio-home-panel rounded-[24px] p-6">
                <div className="grid h-12 w-12 place-items-center rounded-full border border-[color:var(--v0-border)] bg-white text-[1.2rem] text-[#4c78d9] shadow-[0_10px_20px_-18px_rgba(48,72,112,0.22)]">
                  ≡
                </div>
                <h2 className="mt-5 text-[1.3rem] font-semibold tracking-[-0.04em] text-[color:var(--v0-text)]">{copy.browseTitle}</h2>
                <p className="mt-3 text-sm leading-7 text-[color:var(--v0-text-2)]">{copy.browseDescription}</p>
                <div className="mt-5 space-y-3">
                  {copy.browseItems.map((item) => (
                    <div
                      key={item}
                      className="rounded-[18px] border border-[color:var(--v0-border)] bg-white px-4 py-3 text-sm leading-7 text-[color:var(--v0-text)]"
                    >
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              <div className="studio-home-panel rounded-[24px] p-6">
                <div className="grid h-12 w-12 place-items-center rounded-full border border-[color:var(--v0-border)] bg-white text-[1.2rem] text-[#4c78d9] shadow-[0_10px_20px_-18px_rgba(48,72,112,0.22)]">
                  ?
                </div>
                <h2 className="mt-5 text-[1.3rem] font-semibold tracking-[-0.04em] text-[color:var(--v0-text)]">{copy.faqCta}</h2>
                <p className="mt-3 text-sm leading-7 text-[color:var(--v0-text-2)]">
                  {locale === "zh-CN"
                    ? "查找常见问题与使用指南，快速解决你关心的疑问。"
                    : locale === "fr"
                      ? "Retrouvez les questions fréquentes et les guides d’usage pour répondre vite aux points clés."
                      : locale === "es"
                        ? "Consulta preguntas frecuentes y guías de uso para resolver rápido lo importante."
                        : "Find common questions and usage guidance for faster answers."}
                </p>
                <Link
                  href={localizePath(locale, "/faq")}
                  className="mt-6 inline-flex h-11 items-center justify-center rounded-2xl border border-[color:var(--v0-border)] bg-white px-5 text-sm font-medium text-[color:var(--v0-text)] transition hover:border-[color:var(--v0-border-strong)] hover:bg-[rgba(255,255,255,0.88)]"
                >
                  {copy.faqCta}
                  <span className="ml-2" aria-hidden="true">→</span>
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </StudioMarketingShell>
  );
}
