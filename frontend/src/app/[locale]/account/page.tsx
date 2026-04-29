import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";

import { AccountPageView } from "@/components/account/account-page-view";
import { LandingShell } from "@/components/layout/landing-shell";
import { routing } from "@/i18n/routing";

interface AccountPageProps {
  params: Promise<{ locale: string }>;
}

const accountSeoCopy = {
  en: {
    title: "Account",
    description: "Credits, recent runs, and the fastest path back into the image workspace.",
  },
  "zh-CN": {
    title: "账户中心",
    description: "查看积分余额、最近执行记录，并快速回到图片工作台。",
  },
  fr: {
    title: "Compte",
    description: "Crédits, historique récent et retour rapide au workspace image.",
  },
  es: {
    title: "Cuenta",
    description: "Créditos, historial reciente y regreso rápido al workspace.",
  },
} as const;

export async function generateMetadata({ params }: AccountPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  const copy = accountSeoCopy[locale];

  return {
    title: copy.title,
    description: copy.description,
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function LocalizedAccountPage({ params }: AccountPageProps) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  return (
    <LandingShell locale={locale}>
      <AccountPageView locale={locale} />
    </LandingShell>
  );
}
