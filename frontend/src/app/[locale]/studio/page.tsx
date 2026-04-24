import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound, redirect } from "next/navigation";

import { routing } from "@/i18n/routing";
import { localizePath } from "@/lib/i18n";

interface StudioPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: StudioPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  return {
    title: "Backoffice Redirect",
    description: "Legacy studio entry redirected to the unified backoffice console.",
    robots: {
      index: false,
      follow: false,
    },
    alternates: {
      canonical: localizePath(locale, "/backoffice"),
    },
  };
}

/**
 * 历史 `/studio` 入口兼容策略：
 * 1. 当前后台统一入口为 `/backoffice`；
 * 2. 访问旧地址时直接 302 到统一后台，避免继续出现双入口。
 */
export default async function LocalizedStudioPage({ params }: StudioPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  redirect(localizePath(locale, "/backoffice"));
}
