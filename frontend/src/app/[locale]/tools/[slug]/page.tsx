import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";

import { ToolLandingPageView } from "@/components/marketing/tool-landing-page-view";
import { getToolMarketingEntry } from "@/config/marketing";
import { routing } from "@/i18n/routing";
import { getCmsToolLandingContent, getCmsToolLandingSeo } from "@/lib/cms/payload-service";
import { buildMetadata } from "@/lib/seo";

interface ToolDetailPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: ToolDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;

  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  const cmsSeo = await getCmsToolLandingSeo(locale, slug);
  if (cmsSeo) {
    return buildMetadata(locale, cmsSeo);
  }

  const content = getToolMarketingEntry(locale, slug);
  return content ? buildMetadata(locale, content.seo) : {};
}

export default async function LocalizedToolDetailPage({ params }: ToolDetailPageProps) {
  const { locale, slug } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  if (!getToolMarketingEntry(locale, slug)) {
    notFound();
  }

  const cmsContent = await getCmsToolLandingContent(locale, slug);
  return <ToolLandingPageView locale={locale} slug={slug} contentOverride={cmsContent ?? undefined} />;
}
