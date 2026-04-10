import Link from "next/link";

import { localizePath } from "@/lib/i18n";
import type { CmsBlogPostViewModel } from "@/types/cms";
import type { Locale } from "@/types/marketing";

import { LandingShell } from "../layout/landing-shell";
import { StructuredData } from "./structured-data";

/**
 * Blog 详情页首期保持简洁结构，确保 SEO 可读与内容可发布优先。
 */
export function BlogPostPageView({ locale, post }: { locale: Locale; post: CmsBlogPostViewModel }) {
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
    <LandingShell locale={locale}>
      <StructuredData data={structuredData} />

      <section className="v0-section pb-10 pt-10 md:pt-14 lg:pt-18">
        <article className="mx-auto w-full max-w-4xl rounded-[32px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-strong)] p-6 shadow-[var(--v0-shadow)] backdrop-blur-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--v0-text-3)]">{post.publishedAt.slice(0, 10)}</p>
          <h1
            className="mt-4 text-pretty text-4xl font-semibold leading-[0.98] tracking-[-0.055em] text-[color:var(--v0-text)] sm:text-[3rem]"
            style={{ fontFamily: "var(--font-cal-sans), sans-serif" }}
          >
            {post.title}
          </h1>
          <p className="mt-4 text-base leading-8 text-[color:var(--v0-text-2)]">{post.summary}</p>

          {post.tags.length > 0 ? (
            <div className="mt-5 flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <span key={tag} className="rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] px-3 py-1 text-xs text-[color:var(--v0-text-2)]">
                  {tag}
                </span>
              ))}
            </div>
          ) : null}

          <div className="mt-8 space-y-5 text-[15px] leading-8 text-[color:var(--v0-text-2)]">
            {post.body.split("\n").filter(Boolean).map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>

          <div className="mt-10">
            <Link href={localizePath(locale, "/blogs")} className="v0-btn v0-btn-secondary">
              Back to Blogs
            </Link>
          </div>
        </article>
      </section>
    </LandingShell>
  );
}

