import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";

import { BlogsPageView } from "@/components/marketing/blogs-page-view";
import { routing } from "@/i18n/routing";
import { buildMetadata } from "@/lib/seo";
import { getCmsBlogsPage } from "@/lib/cms/payload-service";
import type { Locale, SeoEntry } from "@/types/marketing";

interface LocalizedBlogsPageProps {
  params: Promise<{ locale: string }>;
  searchParams?: Promise<{ page?: string | string[] }>;
}

const blogsSeoByLocale: Record<Locale, SeoEntry> = {
  en: {
    title: "Blogs and Product Updates",
    description: "Read product updates, feature rollouts, and quality notes for the AITOOL image workflow platform.",
    keywords: ["aitool blogs", "product updates", "image ai updates", "feature release notes"],
    path: "/blogs",
    image: "/favicon.ico",
  },
  "zh-CN": {
    title: "Blogs 与产品更新",
    description: "查看 AITOOL 图片工作流平台的产品更新、功能发布与质量优化说明。",
    keywords: ["AITOOL 博客", "产品更新", "图片 AI 更新", "功能发布"],
    path: "/blogs",
    image: "/favicon.ico",
  },
  fr: {
    title: "Blogs et mises à jour produit",
    description: "Consultez les mises à jour produit, les déploiements de fonctionnalités et les notes qualité d’AITOOL.",
    keywords: ["blogs aitool", "mises à jour produit", "updates image ai", "notes de release"],
    path: "/blogs",
    image: "/favicon.ico",
  },
  es: {
    title: "Blogs y actualizaciones de producto",
    description: "Consulta actualizaciones de producto, lanzamientos de funciones y notas de calidad de la plataforma AITOOL.",
    keywords: ["blogs aitool", "actualizaciones de producto", "actualizaciones ia de imagen", "notas de lanzamiento"],
    path: "/blogs",
    image: "/favicon.ico",
  },
};

export async function generateMetadata({ params }: LocalizedBlogsPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  const cmsPage = await getCmsBlogsPage(locale);
  return buildMetadata(locale, cmsPage?.seo ?? blogsSeoByLocale[locale]);
}

export default async function LocalizedBlogsPage({ params, searchParams }: LocalizedBlogsPageProps) {
  const { locale } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const cmsPage = await getCmsBlogsPage(locale);
  const pageParam = Array.isArray(resolvedSearchParams.page) ? resolvedSearchParams.page[0] : resolvedSearchParams.page;
  const currentPage = Number.isFinite(Number(pageParam)) && Number(pageParam) > 0 ? Number(pageParam) : 1;

  return (
    <BlogsPageView
      locale={locale}
      currentPage={currentPage}
      contentOverride={
        cmsPage
          ? {
              badge: cmsPage.badge,
              title: cmsPage.title,
              description: cmsPage.description,
              featureCta: cmsPage.featureCta,
              entries: cmsPage.entries,
            }
          : undefined
      }
    />
  );
}
