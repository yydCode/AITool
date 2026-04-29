import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";

import { WorkspacePageView } from "@/components/tools/workspace-page-view";
import { routing } from "@/i18n/routing";

interface WorkspacePageProps {
  params: Promise<{ locale: string }>;
  searchParams?: Promise<{ tool?: string | string[]; capability?: string | string[] }>;
}

const workspaceSeoCopy = {
  en: {
    title: "Image Workspace",
    description: "Professional image workspace for tool execution.",
  },
  "zh-CN": {
    title: "图片工作台",
    description: "用于专业图片处理执行的独立工作台。",
  },
  fr: {
    title: "Espace image",
    description: "Workspace professionnel pour exécuter les outils image.",
  },
  es: {
    title: "Workspace de imagen",
    description: "Workspace profesional para ejecutar herramientas de imagen.",
  },
} as const;

export async function generateMetadata({ params }: WorkspacePageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  const copy = workspaceSeoCopy[locale];

  return {
    title: copy.title,
    description: copy.description,
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function LocalizedWorkspacePage({ params, searchParams }: WorkspacePageProps) {
  const { locale } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const capabilityParam = resolvedSearchParams.capability;
  const toolParam = resolvedSearchParams.tool;
  const initialCapabilitySlug = Array.isArray(capabilityParam) ? capabilityParam[0] : capabilityParam;
  const legacyToolSlug = Array.isArray(toolParam) ? toolParam[0] : toolParam;

  return (
    <WorkspacePageView
      locale={locale}
      initialCapabilitySlug={initialCapabilitySlug ?? null}
      legacyToolSlug={legacyToolSlug ?? null}
    />
  );
}
