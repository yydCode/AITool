import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";

import { PricingPageView } from "@/components/marketing/page-views";
import { getLocaleMessages } from "@/config/marketing";
import { routing } from "@/i18n/routing";
import { buildMetadata } from "@/lib/seo";

interface LocalizedPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: LocalizedPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  return buildMetadata(locale, getLocaleMessages(locale).pricing.seo);
}

export default async function LocalizedPricingPage({ params }: LocalizedPageProps) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  return <PricingPageView locale={locale} />;
}
