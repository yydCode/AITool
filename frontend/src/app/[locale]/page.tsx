import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";

import { HomePageView } from "@/components/marketing/page-views";
import { getLocaleMessages } from "@/config/marketing";
import { buildMetadata } from "@/lib/seo";
import { getCmsHomeContent, getCmsHomeSeo } from "@/lib/cms/payload-service";
import { routing } from "@/i18n/routing";

interface LocalizedPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: LocalizedPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  const cmsSeo = await getCmsHomeSeo(locale);
  return buildMetadata(locale, cmsSeo ?? getLocaleMessages(locale).home.seo);
}

export default async function LocalizedHomePage({ params }: LocalizedPageProps) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const cmsContent = await getCmsHomeContent(locale);
  return <HomePageView locale={locale} contentOverride={cmsContent ?? undefined} />;
}
