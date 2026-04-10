import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";

import { FaqPageView } from "@/components/marketing/faq-page-view";
import { routing } from "@/i18n/routing";
import { buildMetadata } from "@/lib/seo";
import { getCmsFaqContent, getCmsFaqSeo } from "@/lib/cms/payload-service";
import type { Locale, SeoEntry } from "@/types/marketing";

interface LocalizedFaqPageProps {
  params: Promise<{ locale: string }>;
}

const faqSeoByLocale: Record<Locale, SeoEntry> = {
  en: {
    title: "FAQ",
    description: "Find quick answers about plans, tools, and workflow decisions for AITOOL Studio.",
    keywords: ["faq", "aitool faq", "image ai faq", "pricing faq"],
    path: "/faq",
    image: "/favicon.ico",
  },
  "zh-CN": {
    title: "FAQ 常见问题",
    description: "查看 AITOOL Studio 的常见问题，快速了解工具、价格和使用流程。",
    keywords: ["FAQ", "常见问题", "AITOOL FAQ", "图片工具问答"],
    path: "/faq",
    image: "/favicon.ico",
  },
  fr: {
    title: "FAQ",
    description: "Consultez les réponses rapides sur les outils, les tarifs et le workflow d’AITOOL Studio.",
    keywords: ["faq", "aitool faq", "image ai faq", "tarifs faq"],
    path: "/faq",
    image: "/favicon.ico",
  },
  es: {
    title: "Preguntas frecuentes",
    description: "Consulta respuestas rápidas sobre herramientas, precios y flujo de trabajo de AITOOL Studio.",
    keywords: ["faq", "aitool faq", "preguntas frecuentes ia de imagen", "faq precios"],
    path: "/faq",
    image: "/favicon.ico",
  },
};

export async function generateMetadata({ params }: LocalizedFaqPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  const cmsSeo = await getCmsFaqSeo(locale);
  return buildMetadata(locale, cmsSeo ?? faqSeoByLocale[locale]);
}

export default async function LocalizedFaqPage({ params }: LocalizedFaqPageProps) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const cmsContent = await getCmsFaqContent(locale);
  return (
    <FaqPageView
      locale={locale}
      contentOverride={
        cmsContent
          ? {
              title: cmsContent.title,
              subtitle: cmsContent.subtitle,
              items: cmsContent.items,
            }
          : undefined
      }
    />
  );
}
