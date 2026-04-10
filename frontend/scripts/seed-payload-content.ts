import { enabledLocales, type Locale } from "../src/i18n/locales";
import { getLocaleMessages, getToolMarketingEntry } from "../src/config/marketing";
import { getV0SiteCopy, getV0ToolCopy, type V0FaqEntry } from "../src/config/v0-content";
import { PUBLIC_IMAGE_TOOL_SLUGS } from "../src/lib/public-tools";
import type { SeoEntry } from "../src/types/marketing";

import { loadPayloadScriptConfig, upsertByField, upsertSingleton } from "./payload-script-utils";

interface LocalizedBlogPost {
  slug: string;
  publishedAt: string;
  title: Record<Locale, string>;
  summary: Record<Locale, string>;
  body: Record<Locale, string>;
  tags: Record<Locale, string[]>;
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
    description: "Consultez les mises à jour produit, les déploiements de fonctionnalités et les notes qualité d’AITOOL。",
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

const faqPageTitleByLocale: Record<Locale, { title: string; subtitle: string }> = {
  en: {
    title: "FAQ",
    subtitle: "The most common questions teams ask before they go live.",
  },
  "zh-CN": {
    title: "常见问题",
    subtitle: "图片工具使用过程中最常见的问题。",
  },
  fr: {
    title: "FAQ",
    subtitle: "Les questions les plus fréquentes des équipes avant la mise en production.",
  },
  es: {
    title: "Preguntas frecuentes",
    subtitle: "Las preguntas más comunes que hacen los equipos antes de salir a producción.",
  },
};

const blogsPageCopyByLocale: Record<Locale, { badge: string; title: string; description: string; featureCta: string }> = {
  en: {
    badge: "BLOGS",
    title: "Product updates and feature notes",
    description: "This page collects major updates for the image workflow, including feature launches and quality improvements.",
    featureCta: "View features",
  },
  "zh-CN": {
    badge: "BLOGS",
    title: "产品更新与功能动态",
    description: "这里汇总图片工作流的重要更新，包括功能上线、质量优化和版本说明。",
    featureCta: "查看功能",
  },
  fr: {
    badge: "BLOGS",
    title: "Mises à jour produit et notes de fonctionnalités",
    description: "Cette page regroupe les principales évolutions du workflow image.",
    featureCta: "Voir les fonctionnalités",
  },
  es: {
    badge: "BLOGS",
    title: "Actualizaciones de producto y notas de funciones",
    description: "Esta página reúne las principales actualizaciones del flujo de imagen.",
    featureCta: "Ver funciones",
  },
};

const toolExecuteHintByLocale: Record<Locale, string> = {
  en: "This page is for SEO and capability overview. Use the unified workspace to run and download results.",
  "zh-CN": "当前页面用于 SEO 与能力说明，执行请进入统一工作台。",
  fr: "Cette page sert au SEO et à la présentation. Lancez l’exécution depuis le workspace unifié.",
  es: "Esta página es para SEO y presentación. Ejecuta y descarga desde el workspace unificado.",
};

const blogPosts: LocalizedBlogPost[] = [
  {
    slug: "navigation-refresh-2026-03-30",
    publishedAt: "2026-03-30T08:00:00.000Z",
    title: {
      en: "Navigation refresh: Features / Tools / Resources",
      "zh-CN": "导航结构更新：功能 / 工具 / 资源",
      fr: "Refonte de la navigation : Fonctionnalités / Outils / Ressources",
      es: "Actualización de navegación: Funciones / Herramientas / Recursos",
    },
    summary: {
      en: "Updated the top navigation hierarchy and added a dedicated Resources menu with FAQ and Blogs.",
      "zh-CN": "顶部导航按新结构重排，并新增资源下拉菜单（FAQ 与 Blogs）。",
      fr: "La hiérarchie de navigation a été mise à jour avec un menu Ressources dédié.",
      es: "Se reorganizó la navegación superior y se añadió un menú de Recursos dedicado.",
    },
    body: {
      en: "We updated the main navigation to separate Features, Tools, and Resources.\n\nThis reduces first-visit friction and makes FAQ/Blogs easier to discover from every locale entry.",
      "zh-CN": "我们调整了主导航结构，将 Features、Tools、Resources 分层展示。\n\n这样可以降低首次访问用户的理解成本，并提升 FAQ 与 Blogs 的可达性。",
      fr: "Nous avons ajusté la navigation principale en séparant clairement Features, Tools et Resources.\n\nCe changement améliore la découverte de FAQ et Blogs sur toutes les langues.",
      es: "Ajustamos la navegación principal separando Features, Tools y Resources.\n\nEsto mejora el descubrimiento de FAQ y Blogs en todos los idiomas.",
    },
    tags: {
      en: ["navigation", "information-architecture"],
      "zh-CN": ["导航", "信息架构"],
      fr: ["navigation", "architecture-info"],
      es: ["navegacion", "arquitectura"],
    },
  },
  {
    slug: "theme-system-upgrade-2026-03-28",
    publishedAt: "2026-03-28T08:00:00.000Z",
    title: {
      en: "Theme system upgrade: light and dark modes",
      "zh-CN": "主题系统升级：浅色 / 深色双主题",
      fr: "Mise à niveau des thèmes : clair et sombre",
      es: "Actualización del sistema de temas: claro y oscuro",
    },
    summary: {
      en: "Introduced a dual-theme token system and improved readability across workspace and marketing pages.",
      "zh-CN": "完成双主题令牌化改造，并提升工作台与营销页在浅色模式下的一致可读性。",
      fr: "Nous avons introduit un système de tokens double thème avec une meilleure lisibilité globale.",
      es: "Introdujimos un sistema de tokens de doble tema y mejoramos la legibilidad global.",
    },
    body: {
      en: "This release formalizes theme tokens for both light and dark surfaces.\n\nThe goal is to preserve contrast consistency for marketing and workspace flows under one visual language.",
      "zh-CN": "本次更新统一了浅色与深色主题的视觉令牌。\n\n核心目标是在营销页和工作台之间保持一致的对比度与阅读节奏。",
      fr: "Cette version formalise les tokens visuels pour les modes clair et sombre.\n\nL’objectif est de conserver une cohérence de contraste sur le marketing et le workspace.",
      es: "Esta versión formaliza los tokens visuales para modo claro y oscuro.\n\nEl objetivo es mantener una consistencia de contraste en marketing y workspace.",
    },
    tags: {
      en: ["theme", "design-system"],
      "zh-CN": ["主题", "设计系统"],
      fr: ["theme", "design-system"],
      es: ["tema", "sistema-diseno"],
    },
  },
  {
    slug: "magic-eraser-precision-2026-03-25",
    publishedAt: "2026-03-25T08:00:00.000Z",
    title: {
      en: "Magic Eraser precision improvements",
      "zh-CN": "Magic Eraser 局部移除精度增强",
      fr: "Améliorations de précision pour Magic Eraser",
      es: "Mejoras de precisión en Magic Eraser",
    },
    summary: {
      en: "Improved strict local removal behavior and introduced mask-based area selection.",
      "zh-CN": "强化严格局部移除策略，并补齐涂抹/框选选区能力，让结果更可控。",
      fr: "Comportement de suppression locale renforcé avec sélection par masque.",
      es: "Mejoramos la eliminación local estricta e introdujimos selección por máscara.",
    },
    body: {
      en: "Magic Eraser now handles edge cleanup with stricter local constraints.\n\nWe also improved mask-area consistency so repeated edits are easier to control in production.",
      "zh-CN": "Magic Eraser 在边缘清理场景下使用更严格的局部约束。\n\n同时增强了选区一致性，减少批量任务中的重复返工。",
      fr: "Magic Eraser applique désormais des contraintes locales plus strictes pour le nettoyage des bords.\n\nLa cohérence des zones masquées a aussi été renforcée pour les usages de production.",
      es: "Magic Eraser ahora aplica restricciones locales más estrictas para limpiar bordes.\n\nTambién mejoramos la consistencia de las áreas enmascaradas para uso en producción.",
    },
    tags: {
      en: ["magic-eraser", "quality"],
      "zh-CN": ["magic-eraser", "质量"],
      fr: ["magic-eraser", "qualite"],
      es: ["magic-eraser", "calidad"],
    },
  },
];

function localized<T>(resolve: (locale: Locale) => T): Record<string, T> {
  const output: Record<string, T> = {};
  for (const locale of enabledLocales) {
    output[locale] = resolve(locale);
  }
  return output;
}

function toLocalizedFaq(value: Record<Locale, V0FaqEntry[]>): Record<string, V0FaqEntry[]> {
  return localized((locale) => value[locale]);
}

function toLocalizedSeo(value: Record<Locale, SeoEntry>): Record<string, unknown> {
  return {
    title: localized((locale) => value[locale].title),
    description: localized((locale) => value[locale].description),
    keywords: localized((locale) => value[locale].keywords),
    path: localized((locale) => value[locale].path),
    ogImage: localized((locale) => value[locale].image),
  };
}

async function run(): Promise<void> {
  const dryRun = process.argv.includes("--dry-run");
  const config = loadPayloadScriptConfig();

  const faqByLocale = localized((locale) => getV0SiteCopy(locale).pricing.faq);
  const homeSeoByLocale = localized((locale) => getLocaleMessages(locale).home.seo);
  const pricingSeoByLocale = localized((locale) => getLocaleMessages(locale).pricing.seo);

  console.log(`[cms:seed] start, dryRun=${dryRun}`);
  console.log(`[cms:seed] target=${config.baseUrl}`);

  const homeDocument: Record<string, unknown> = {
    _status: "published",
    seo: toLocalizedSeo(homeSeoByLocale),
    badge: localized((locale) => getV0SiteCopy(locale).home.badge),
    title: localized((locale) => getV0SiteCopy(locale).home.title),
    description: localized((locale) => getV0SiteCopy(locale).home.description),
    primaryCta: localized((locale) => getV0SiteCopy(locale).home.primaryCta),
    secondaryCta: localized((locale) => getV0SiteCopy(locale).home.secondaryCta),
    bentoTitle: localized((locale) => getV0SiteCopy(locale).home.bentoTitle),
    bentoDescription: localized((locale) => getV0SiteCopy(locale).home.bentoDescription),
    toolSectionTitle: localized((locale) => getV0SiteCopy(locale).home.toolSectionTitle),
    toolSectionDescription: localized((locale) => getV0SiteCopy(locale).home.toolSectionDescription),
    examplesTitle: localized((locale) => getV0SiteCopy(locale).home.examplesTitle),
    examplesDescription: localized((locale) => getV0SiteCopy(locale).home.examplesDescription),
    finalTitle: localized((locale) => getV0SiteCopy(locale).home.finalTitle),
    finalDescription: localized((locale) => getV0SiteCopy(locale).home.finalDescription),
  };
  const homeResult = await upsertSingleton(config, config.collections.homePage, homeDocument, { dryRun });
  console.log(`[cms:seed] ${homeResult} ${config.collections.homePage}`);

  const pricingDocument: Record<string, unknown> = {
    _status: "published",
    seo: toLocalizedSeo(pricingSeoByLocale),
    badge: localized((locale) => getV0SiteCopy(locale).pricing.badge),
    title: localized((locale) => getV0SiteCopy(locale).pricing.title),
    description: localized((locale) => getV0SiteCopy(locale).pricing.description),
    monthlyLabel: localized((locale) => getV0SiteCopy(locale).pricing.monthlyLabel),
    yearlyLabel: localized((locale) => getV0SiteCopy(locale).pricing.yearlyLabel),
    savingsLabel: localized((locale) => getV0SiteCopy(locale).pricing.savingsLabel),
    note: localized((locale) => getV0SiteCopy(locale).pricing.note),
    plans: localized((locale) => getV0SiteCopy(locale).pricing.plans),
    faqTitle: localized((locale) => getV0SiteCopy(locale).pricing.faqTitle),
    faqDescription: localized((locale) => getV0SiteCopy(locale).pricing.faqDescription),
    faq: toLocalizedFaq(faqByLocale),
    finalTitle: localized((locale) => getV0SiteCopy(locale).pricing.finalTitle),
    finalDescription: localized((locale) => getV0SiteCopy(locale).pricing.finalDescription),
  };
  const pricingResult = await upsertSingleton(config, config.collections.pricingPage, pricingDocument, { dryRun });
  console.log(`[cms:seed] ${pricingResult} ${config.collections.pricingPage}`);

  const faqDocument: Record<string, unknown> = {
    _status: "published",
    seo: toLocalizedSeo(faqSeoByLocale),
    title: localized((locale) => faqPageTitleByLocale[locale].title),
    subtitle: localized((locale) => faqPageTitleByLocale[locale].subtitle),
    items: toLocalizedFaq(faqByLocale),
  };
  const faqResult = await upsertSingleton(config, config.collections.faqPage, faqDocument, { dryRun });
  console.log(`[cms:seed] ${faqResult} ${config.collections.faqPage}`);

  const blogsDocument: Record<string, unknown> = {
    _status: "published",
    seo: toLocalizedSeo(blogsSeoByLocale),
    badge: localized((locale) => blogsPageCopyByLocale[locale].badge),
    title: localized((locale) => blogsPageCopyByLocale[locale].title),
    description: localized((locale) => blogsPageCopyByLocale[locale].description),
    featureCta: localized((locale) => blogsPageCopyByLocale[locale].featureCta),
  };
  const blogsResult = await upsertSingleton(config, config.collections.blogsPage, blogsDocument, { dryRun });
  console.log(`[cms:seed] ${blogsResult} ${config.collections.blogsPage}`);

  const opsConfigDocument: Record<string, unknown> = {
    _status: "published",
    hiddenToolSlugs: [],
    announcementBar: {
      enabled: false,
      text: localized(() => ""),
    },
    campaignSlots: [],
    keywordSets: [],
    redirects: [],
    experiments: [],
  };
  const opsConfigResult = await upsertSingleton(config, config.collections.opsConfig, opsConfigDocument, { dryRun });
  console.log(`[cms:seed] ${opsConfigResult} ${config.collections.opsConfig}`);

  for (const slug of PUBLIC_IMAGE_TOOL_SLUGS) {
    const toolDocument: Record<string, unknown> = {
      _status: "published",
      toolSlug: slug,
      seo: toLocalizedSeo(
        localized((locale) => {
          const entry = getToolMarketingEntry(locale, slug);
          if (!entry) {
            throw new Error(`missing tool marketing entry for slug=${slug}, locale=${locale}`);
          }
          return entry.seo;
        }),
      ),
      title: localized((locale) => {
        const copy = getV0ToolCopy(locale, slug);
        if (!copy) {
          throw new Error(`missing tool copy for slug=${slug}, locale=${locale}`);
        }
        return copy.title;
      }),
      eyebrow: localized((locale) => {
        const copy = getV0ToolCopy(locale, slug);
        if (!copy) {
          throw new Error(`missing tool copy for slug=${slug}, locale=${locale}`);
        }
        return copy.eyebrow;
      }),
      executeHint: localized((locale) => toolExecuteHintByLocale[locale]),
      faq: localized((locale) => {
        const copy = getV0ToolCopy(locale, slug);
        if (!copy) {
          throw new Error(`missing tool copy for slug=${slug}, locale=${locale}`);
        }
        return copy.faq;
      }),
    };
    const toolResult = await upsertByField(config, config.collections.toolLandingPage, "toolSlug", slug, toolDocument, {
      locale: "en",
      dryRun,
    });
    console.log(`[cms:seed] ${toolResult} ${config.collections.toolLandingPage} (${slug})`);
  }

  for (const post of blogPosts) {
    const postDocument: Record<string, unknown> = {
      _status: "published",
      slug: localized(() => post.slug),
      publishedAt: post.publishedAt,
      title: localized((locale) => post.title[locale]),
      summary: localized((locale) => post.summary[locale]),
      body: localized((locale) => post.body[locale]),
      tags: localized((locale) => post.tags[locale]),
      seo: {
        title: localized((locale) => post.title[locale]),
        description: localized((locale) => post.summary[locale]),
        keywords: localized((locale) => post.tags[locale]),
        path: localized(() => `/blogs/${post.slug}`),
        ogImage: localized(() => "/favicon.ico"),
      },
    };
    const postResult = await upsertByField(config, config.collections.blogPost, "slug", post.slug, postDocument, {
      locale: "en",
      dryRun,
    });
    console.log(`[cms:seed] ${postResult} ${config.collections.blogPost} (${post.slug})`);
  }

  console.log("[cms:seed] completed");
}

run().catch((error: unknown) => {
  console.error("[cms:seed] failed", error);
  process.exitCode = 1;
});
