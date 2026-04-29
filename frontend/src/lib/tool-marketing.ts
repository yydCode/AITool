import { getToolMarketingEntry, getLocaleMessages } from "@/config/marketing";
import { getToolCatalogEntry } from "@/features/tools/tool-catalog";
import type { ToolDetail, ToolSummary } from "@/types/contracts";
import type { Locale, LocalizedToolCard } from "@/types/marketing";

const fallbackToolCtaLabel: Record<Locale, string> = {
  en: "Open tool",
  "zh-CN": "打开工具",
  fr: "Ouvrir l’outil",
  es: "Abrir herramienta",
};

function fallbackTitle(tool: ToolSummary): string {
  return tool.name || tool.slug;
}

function fallbackDescription(tool: ToolSummary): string {
  return tool.description || tool.slug;
}

export function getLocalizedToolCard(locale: Locale, tool: ToolSummary): LocalizedToolCard {
  const entry = getToolMarketingEntry(locale, tool.slug);
  const catalogEntry = getToolCatalogEntry(locale, tool.slug);

  if (!entry) {
    return {
      slug: tool.slug,
      href: tool.slug,
      eyebrow: tool.category,
      title: fallbackTitle(tool),
      description: fallbackDescription(tool),
      tags: [tool.category],
      ctaLabel: fallbackToolCtaLabel[locale],
      isActive: tool.is_active,
      category: tool.category,
      creditSummary: catalogEntry?.creditSummary,
      bestFor: catalogEntry?.bestFor,
    };
  }

  return {
    slug: tool.slug,
    href: tool.slug,
    eyebrow: entry.card.eyebrow,
    title: entry.card.title,
    description: entry.card.description,
    tags: entry.card.tags,
    ctaLabel: entry.card.ctaLabel,
    isActive: tool.is_active,
    category: entry.card.tags[0] ?? tool.category,
    creditSummary: catalogEntry?.creditSummary,
    bestFor: catalogEntry?.bestFor,
  };
}

export function getLocalizedToolDetail(locale: Locale, tool: ToolDetail) {
  const entry = getToolMarketingEntry(locale, tool.slug);
  const messages = getLocaleMessages(locale);

  return {
    cardTitle: entry?.card.title ?? fallbackTitle(tool),
    cardDescription: entry?.card.description ?? fallbackDescription(tool),
    categoryLabel: messages.common.categoryLabel,
    modelLabel: messages.common.modelLabel,
    statusLabel: messages.common.statusLabel,
    activeLabel: messages.common.activeLabel,
    inactiveLabel: messages.common.inactiveLabel,
  };
}
