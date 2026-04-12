import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";

import { BackofficeLoginPageView } from "@/components/backoffice/backoffice-login-page-view";
import { routing } from "@/i18n/routing";

interface BackofficeLoginPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: BackofficeLoginPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  return {
    title: "Backoffice Login",
    description: "Dedicated admin authentication entry for backoffice.",
    robots: { index: false, follow: false },
  };
}

export default async function LocalizedBackofficeLoginPage({ params }: BackofficeLoginPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  return <BackofficeLoginPageView locale={locale} />;
}
