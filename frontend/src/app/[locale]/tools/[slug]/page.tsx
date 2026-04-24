import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound, redirect } from "next/navigation";

import { getToolMarketingEntry } from "@/config/marketing";
import { routing } from "@/i18n/routing";
import { buildWorkspaceToolHref } from "@/lib/workspace-routing";

interface ToolDetailPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: ToolDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;

  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  const toolEntry = getToolMarketingEntry(locale, slug);
  if (!toolEntry) {
    return {};
  }

  return {
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function LocalizedToolDetailPage({ params }: ToolDetailPageProps) {
  const { locale, slug } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const toolEntry = getToolMarketingEntry(locale, slug);
  if (!toolEntry) {
    notFound();
  }

  redirect(buildWorkspaceToolHref(locale, slug));
}
