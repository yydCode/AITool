import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";

import { HomePageView } from "@/components/marketing/page-views";
import { getLocaleMessages } from "@/config/marketing";
import { buildMetadata } from "@/lib/seo";
import { routing } from "@/i18n/routing";

interface LocalizedPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: LocalizedPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  return buildMetadata(locale, getLocaleMessages(locale).home.seo);
}

export default async function LocalizedHomePage({ params }: LocalizedPageProps) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  return <HomePageView locale={locale} />;
}
