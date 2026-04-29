import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";

import { BlogPostPageView } from "@/components/marketing/blog-post-page-view";
import { routing } from "@/i18n/routing";
import { getCmsBlogPost, getCmsBlogsPage } from "@/lib/cms/payload-service";
import { buildMetadata } from "@/lib/seo";

interface LocalizedBlogDetailPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: LocalizedBlogDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;

  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  const post = await getCmsBlogPost(locale, slug);
  if (!post) {
    return {};
  }
  return buildMetadata(locale, post.seo);
}

export default async function LocalizedBlogDetailPage({ params }: LocalizedBlogDetailPageProps) {
  const { locale, slug } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const [post, blogsPage] = await Promise.all([getCmsBlogPost(locale, slug), getCmsBlogsPage(locale)]);
  if (!post) {
    notFound();
  }

  const articleIndex = blogsPage?.entries.findIndex((entry) => entry.slug === slug) ?? -1;
  const adjacentPosts =
    articleIndex >= 0
      ? {
          newer: blogsPage?.entries[articleIndex - 1] ?? null,
          older: blogsPage?.entries[articleIndex + 1] ?? null,
        }
      : undefined;

  return <BlogPostPageView locale={locale} post={post} adjacentPosts={adjacentPosts} />;
}
