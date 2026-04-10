import type { SeoEntry } from "@/types/marketing";
import type { V0FaqEntry, V0PricingPlan } from "@/config/v0-content";

/**
 * Payload 本地化字段在运行时可能是两种形态：
 * 1. 非本地化字段: 直接是基础值。
 * 2. 本地化字段: 以 locale code 为 key 的对象。
 */
export type LocalizedValue<T> = T | Record<string, T | undefined>;

export interface CmsBlogsStoryItem {
  id: string;
  badge: string;
  title: string;
  description: string;
  imageSrc?: string;
  imageAlt?: string;
}

export interface CmsBlogsStory {
  eyebrow: string;
  title: string;
  description: string;
  items: CmsBlogsStoryItem[];
}

export interface CmsBlogListItem {
  slug: string;
  date: string;
  title: string;
  summary: string;
  tags: string[];
}

export interface CmsBlogsPageViewModel {
  seo: SeoEntry;
  badge: string;
  title: string;
  description: string;
  featureCta: string;
  entries: CmsBlogListItem[];
  story: CmsBlogsStory | null;
}

export interface CmsBlogPostViewModel {
  slug: string;
  publishedAt: string;
  title: string;
  summary: string;
  body: string;
  tags: string[];
  seo: SeoEntry;
}

export interface CmsCtaOverride {
  label?: string;
  href?: string;
}

export interface CmsHomeContentOverride {
  badge?: string;
  title?: string;
  description?: string;
  primaryCta?: CmsCtaOverride;
  secondaryCta?: CmsCtaOverride;
  bentoTitle?: string;
  bentoDescription?: string;
  toolSectionTitle?: string;
  toolSectionDescription?: string;
  examplesTitle?: string;
  examplesDescription?: string;
  finalTitle?: string;
  finalDescription?: string;
}

export interface CmsPricingContentOverride {
  badge?: string;
  title?: string;
  description?: string;
  monthlyLabel?: string;
  yearlyLabel?: string;
  savingsLabel?: string;
  note?: string;
  plans?: V0PricingPlan[];
  faqTitle?: string;
  faqDescription?: string;
  faq?: V0FaqEntry[];
  finalTitle?: string;
  finalDescription?: string;
}

export interface CmsFaqContentOverride {
  title?: string;
  subtitle?: string;
  items?: V0FaqEntry[];
}

export interface CmsToolLandingContentOverride {
  title?: string;
  eyebrow?: string;
  executeHint?: string;
  faq?: V0FaqEntry[];
}

export interface CmsAnnouncementBar {
  text: string;
  href?: string;
  ctaLabel?: string;
}

export interface CmsOpsConfigViewModel {
  hiddenToolSlugs: string[];
  announcementBar: CmsAnnouncementBar | null;
  campaignSlots: {
    slot: string;
    enabled: boolean;
    title: string;
    href?: string;
  }[];
  keywordSets: {
    key: string;
    values: string[];
  }[];
  redirects: {
    source: string;
    destination: string;
    statusCode: 301 | 302;
  }[];
  experiments: {
    key: string;
    enabled: boolean;
    variant?: string;
  }[];
}
