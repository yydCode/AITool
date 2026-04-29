import Link from "next/link";

import { localizePath } from "@/lib/i18n";
import type { CmsBlogListItem, CmsBlogPostViewModel } from "@/types/cms";
import type { Locale } from "@/types/marketing";

import { StructuredData } from "./structured-data";
import { StudioMarketingShell } from "./studio-marketing-shell";

interface AdjacentBlogEntry {
  older?: CmsBlogListItem | null;
  newer?: CmsBlogListItem | null;
}

const blogPostLocaleCopy: Record<
  Locale,
  {
    badge: string;
    bodyLabel: string;
    summaryLabel: string;
    resourcesLabel: string;
    readTimeLabel: string;
    paragraphLabel: string;
    olderLabel: string;
    newerLabel: string;
    backToBlogsLabel: string;
    browseFaqLabel: string;
    browseBlogsLabel: string;
  }
> = {
  en: {
    badge: "Resources / Blogs",
    bodyLabel: "Article",
    summaryLabel: "In this update",
    resourcesLabel: "Continue browsing",
    readTimeLabel: "min read",
    paragraphLabel: "paragraphs",
    olderLabel: "Older post",
    newerLabel: "Newer post",
    backToBlogsLabel: "Back to Blogs",
    browseFaqLabel: "View FAQ",
    browseBlogsLabel: "Browse all posts",
  },
  "zh-CN": {
    badge: "资源 / Blogs",
    bodyLabel: "正文",
    summaryLabel: "本次更新",
    resourcesLabel: "继续浏览",
    readTimeLabel: "分钟阅读",
    paragraphLabel: "段内容",
    olderLabel: "更早一篇",
    newerLabel: "更新一篇",
    backToBlogsLabel: "返回 Blogs",
    browseFaqLabel: "查看 FAQ",
    browseBlogsLabel: "浏览全部文章",
  },
  fr: {
    badge: "Ressources / Blogs",
    bodyLabel: "Article",
    summaryLabel: "Dans cette mise à jour",
    resourcesLabel: "Continuer la lecture",
    readTimeLabel: "min de lecture",
    paragraphLabel: "paragraphes",
    olderLabel: "Article plus ancien",
    newerLabel: "Article plus récent",
    backToBlogsLabel: "Retour aux blogs",
    browseFaqLabel: "Voir la FAQ",
    browseBlogsLabel: "Voir tous les articles",
  },
  es: {
    badge: "Recursos / Blogs",
    bodyLabel: "Artículo",
    summaryLabel: "En esta actualización",
    resourcesLabel: "Seguir navegando",
    readTimeLabel: "min de lectura",
    paragraphLabel: "párrafos",
    olderLabel: "Artículo anterior",
    newerLabel: "Artículo más reciente",
    backToBlogsLabel: "Volver a Blogs",
    browseFaqLabel: "Ver FAQ",
    browseBlogsLabel: "Ver todas las entradas",
  },
};

function estimateReadingMinutes(body: string, locale: Locale): number {
  const cjkCharacters = (body.match(/[\u3400-\u9FFF]/g) ?? []).length;
  const latinWords = body
    .replace(/[\u3400-\u9FFF]/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  const unitsPerMinute = locale === "zh-CN" ? 320 : 220;
  const totalUnits = locale === "zh-CN" ? cjkCharacters + latinWords * 2 : latinWords + Math.ceil(cjkCharacters / 2);
  return Math.max(1, Math.ceil(totalUnits / unitsPerMinute));
}

/**
 * 文章详情页需要兼顾“少量更新说明”和“后续长文扩展”两种场景。
 * 因此布局采用统一营销壳层 + 阅读正文区 + 侧栏信息区，避免继续停留在单卡片公告样式。
 */
export async function BlogPostPageView({
  locale,
  post,
  adjacentPosts,
}: {
  locale: Locale;
  post: CmsBlogPostViewModel;
  adjacentPosts?: AdjacentBlogEntry;
}) {
  const copy = blogPostLocaleCopy[locale] ?? blogPostLocaleCopy.en;
  const paragraphs = post.body
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const readingMinutes = estimateReadingMinutes(post.body, locale);
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.seo.title,
    description: post.seo.description,
    datePublished: post.publishedAt,
    dateModified: post.publishedAt,
    keywords: post.seo.keywords.join(", "),
  };

  return (
    <StudioMarketingShell locale={locale} activeItem="resources">
      <StructuredData data={structuredData} />

      <section className="v0-section pb-14 pt-8 md:pt-10">
        <div className="v0-shell grid gap-8">
          <article className="studio-home-panel rounded-[30px] p-6 md:p-8">
            <p className="v0-eyebrow">{copy.badge}</p>
            <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-[color:var(--v0-text-3)]">
              <span>{post.publishedAt.slice(0, 10)}</span>
              <span className="h-1 w-1 rounded-full bg-[rgba(107,125,157,0.54)]" aria-hidden="true" />
              <span>
                {readingMinutes} {copy.readTimeLabel}
              </span>
              <span className="h-1 w-1 rounded-full bg-[rgba(107,125,157,0.54)]" aria-hidden="true" />
              <span>
                {paragraphs.length} {copy.paragraphLabel}
              </span>
            </div>
            <h1 className="mt-4 max-w-[18ch] text-pretty text-[clamp(2.4rem,4.6vw,4.3rem)] font-semibold tracking-[-0.065em] text-[color:var(--v0-text)]">
              {post.title}
            </h1>
            <p className="mt-5 max-w-4xl text-[17px] leading-9 text-[color:var(--v0-text-2)]">{post.summary}</p>

            {post.tags.length > 0 ? (
              <div className="mt-6 flex flex-wrap gap-3">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex h-10 items-center rounded-full border border-[color:var(--v0-border)] bg-white px-4 text-sm font-medium text-[color:var(--v0-text-2)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
          </article>

          <div className="grid gap-8 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
            <aside className="grid gap-5 lg:sticky lg:top-28">
              <div className="studio-home-panel rounded-[24px] p-6">
                <div className="text-[11px] font-semibold tracking-[0.16em] text-[color:var(--v0-text-3)]">{copy.summaryLabel}</div>
                <p className="mt-4 text-sm leading-7 text-[color:var(--v0-text-2)]">{post.summary}</p>
                <div className="mt-5 space-y-3">
                  <div className="rounded-[18px] border border-[color:var(--v0-border)] bg-white px-4 py-3">
                    <div className="text-[11px] font-semibold tracking-[0.14em] text-[color:var(--v0-text-3)]">{copy.readTimeLabel}</div>
                    <div className="mt-2 text-sm font-medium text-[color:var(--v0-text)]">{readingMinutes}</div>
                  </div>
                  <div className="rounded-[18px] border border-[color:var(--v0-border)] bg-white px-4 py-3">
                    <div className="text-[11px] font-semibold tracking-[0.14em] text-[color:var(--v0-text-3)]">{copy.paragraphLabel}</div>
                    <div className="mt-2 text-sm font-medium text-[color:var(--v0-text)]">{paragraphs.length}</div>
                  </div>
                </div>
              </div>

              <div className="studio-home-panel rounded-[24px] p-6">
                <div className="text-[11px] font-semibold tracking-[0.16em] text-[color:var(--v0-text-3)]">{copy.resourcesLabel}</div>
                <div className="mt-5 grid gap-3">
                  <Link
                    href={localizePath(locale, "/blogs")}
                    className="inline-flex h-11 items-center justify-center rounded-2xl border border-[color:var(--v0-border)] bg-white px-5 text-sm font-medium text-[color:var(--v0-text)] transition hover:border-[color:var(--v0-border-strong)] hover:bg-[rgba(255,255,255,0.88)]"
                  >
                    {copy.browseBlogsLabel}
                  </Link>
                  <Link
                    href={localizePath(locale, "/faq")}
                    className="inline-flex h-11 items-center justify-center rounded-2xl border border-[color:var(--v0-border)] bg-white px-5 text-sm font-medium text-[color:var(--v0-text)] transition hover:border-[color:var(--v0-border-strong)] hover:bg-[rgba(255,255,255,0.88)]"
                  >
                    {copy.browseFaqLabel}
                  </Link>
                </div>
              </div>
            </aside>

            <div className="grid gap-6">
              <article className="studio-home-panel rounded-[28px] p-6 md:p-8">
                <div className="text-[11px] font-semibold tracking-[0.16em] text-[color:var(--v0-text-3)]">{copy.bodyLabel}</div>
                <div className="mt-6 space-y-7 text-[16px] leading-9 text-[color:var(--v0-text-2)]">
                  {paragraphs.map((paragraph, index) => (
                    <p
                      key={`${index}-${paragraph}`}
                      className={index === 0 ? "text-[1.08rem] leading-9 text-[color:var(--v0-text)]" : undefined}
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>
              </article>

              <div className="grid gap-4 md:grid-cols-2">
                {adjacentPosts?.newer ? (
                  <Link
                    href={localizePath(locale, `/blogs/${adjacentPosts.newer.slug}`)}
                    className="studio-home-panel rounded-[24px] p-5 transition hover:border-[color:var(--v0-border-strong)]"
                  >
                    <div className="text-[11px] font-semibold tracking-[0.14em] text-[color:var(--v0-text-3)]">{copy.newerLabel}</div>
                    <div className="mt-3 text-lg font-semibold tracking-[-0.03em] text-[color:var(--v0-text)]">{adjacentPosts.newer.title}</div>
                    <div className="mt-3 text-sm text-[color:var(--v0-text-3)]">{adjacentPosts.newer.date}</div>
                  </Link>
                ) : (
                  <div className="studio-home-panel rounded-[24px] p-5 opacity-70">
                    <div className="text-[11px] font-semibold tracking-[0.14em] text-[color:var(--v0-text-3)]">{copy.newerLabel}</div>
                    <div className="mt-3 text-sm leading-7 text-[color:var(--v0-text-2)]">{copy.backToBlogsLabel}</div>
                  </div>
                )}

                {adjacentPosts?.older ? (
                  <Link
                    href={localizePath(locale, `/blogs/${adjacentPosts.older.slug}`)}
                    className="studio-home-panel rounded-[24px] p-5 transition hover:border-[color:var(--v0-border-strong)]"
                  >
                    <div className="text-[11px] font-semibold tracking-[0.14em] text-[color:var(--v0-text-3)]">{copy.olderLabel}</div>
                    <div className="mt-3 text-lg font-semibold tracking-[-0.03em] text-[color:var(--v0-text)]">{adjacentPosts.older.title}</div>
                    <div className="mt-3 text-sm text-[color:var(--v0-text-3)]">{adjacentPosts.older.date}</div>
                  </Link>
                ) : (
                  <div className="studio-home-panel rounded-[24px] p-5 opacity-70">
                    <div className="text-[11px] font-semibold tracking-[0.14em] text-[color:var(--v0-text-3)]">{copy.olderLabel}</div>
                    <div className="mt-3 text-sm leading-7 text-[color:var(--v0-text-2)]">{copy.backToBlogsLabel}</div>
                  </div>
                )}
              </div>

              <div>
                <Link href={localizePath(locale, "/blogs")} className="studio-home-dark-button inline-flex justify-center px-5">
                  {copy.backToBlogsLabel}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </StudioMarketingShell>
  );
}
