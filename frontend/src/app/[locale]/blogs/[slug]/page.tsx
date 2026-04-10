import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";

import { BlogPostPageView } from "@/components/marketing/blog-post-page-view";
import { routing } from "@/i18n/routing";
import { getCmsBlogPost } from "@/lib/cms/payload-service";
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

  const post = await getCmsBlogPost(locale, slug);
  if (!post) {
    notFound();
  }

  return <BlogPostPageView locale={locale} post={post} />;
}
