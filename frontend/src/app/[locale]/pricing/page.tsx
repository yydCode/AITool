import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";

import { PricingPageView } from "@/components/marketing/page-views";
import { getLocaleMessages } from "@/config/marketing";
import { routing } from "@/i18n/routing";
import { buildMetadata } from "@/lib/seo";
import { getCmsPricingContent, getCmsPricingSeo } from "@/lib/cms/payload-service";

interface LocalizedPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: LocalizedPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  const cmsSeo = await getCmsPricingSeo(locale);
  return buildMetadata(locale, cmsSeo ?? getLocaleMessages(locale).pricing.seo);
}

export default async function LocalizedPricingPage({ params }: LocalizedPageProps) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const cmsContent = await getCmsPricingContent(locale);
  return <PricingPageView locale={locale} contentOverride={cmsContent ?? undefined} />;
}
