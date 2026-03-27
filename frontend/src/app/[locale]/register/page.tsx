import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";

import { AuthPageView } from "@/components/marketing/page-views";
import { getLocaleMessages } from "@/config/marketing";
import { buildMetadata } from "@/lib/seo";
import { routing } from "@/i18n/routing";

interface LocalizedAuthPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: LocalizedAuthPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  return buildMetadata(locale, getLocaleMessages(locale).auth.register.seo);
}

export default async function LocalizedRegisterPage({ params }: LocalizedAuthPageProps) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  return <AuthPageView locale={locale} mode="register" />;
}
