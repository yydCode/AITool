import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";

import { BackofficePageView } from "@/components/backoffice/backoffice-page-view";
import { routing } from "@/i18n/routing";

interface BackofficePageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: BackofficePageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  return {
    title: "Backoffice Console",
    description: "Operational backoffice console for content, ops config, billing analytics, compliance, and audit.",
    robots: { index: false, follow: false },
  };
}

export default async function LocalizedBackofficePage({ params }: BackofficePageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  return <BackofficePageView locale={locale} />;
}
