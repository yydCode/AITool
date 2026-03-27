import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";

import { ToolLandingPageView } from "@/components/marketing/page-views";
import { getToolMarketingEntry } from "@/config/marketing";
import { routing } from "@/i18n/routing";
import { buildMetadata } from "@/lib/seo";

interface ToolDetailPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: ToolDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;

  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  const content = getToolMarketingEntry(locale, slug);

  if (!content) {
    return {};
  }

  return buildMetadata(locale, content.seo);
}

export default async function LocalizedToolDetailPage({ params }: ToolDetailPageProps) {
  const { locale, slug } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  if (!getToolMarketingEntry(locale, slug)) {
    notFound();
  }

  return <ToolLandingPageView locale={locale} slug={slug} />;
}
