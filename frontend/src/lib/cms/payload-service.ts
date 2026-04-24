import { unstable_cache } from "next/cache";

import { env } from "@/config/env";
import type { V0FaqEntry, V0PricingPlan } from "@/config/v0-content";
import { enabledLocales } from "@/i18n/locales";
import { localizePath } from "@/lib/i18n";
import type {
  CmsAnnouncementBar,
  CmsBlogListItem,
  CmsBlogPostViewModel,
  CmsBlogsPageViewModel,
  CmsFaqContentOverride,
  CmsHomeContentOverride,
  CmsOpsConfigViewModel,
  CmsPricingContentOverride,
  CmsToolLandingContentOverride,
} from "@/types/cms";
import type { Locale, SeoEntry } from "@/types/marketing";

import {
  isSupportedToolSlug,
  sanitizeToolSlugList,
  resolveLocalizedDateString,
  resolveLocalizedString,
  resolveLocalizedStringArray,
  resolveLocalizedValue,
  resolveOgImage,
} from "./mapper";

const CMS_REVALIDATE_SECONDS = 60;
const FALLBACK_OG_IMAGE = "/favicon.ico";

interface PayloadListResponse {
  docs?: unknown[];
}

interface PayloadAuthHeaders {
  authorization?: string;
  payloadApiKey?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function unwrapLocalizedObject(value: unknown, locale: Locale): Record<string, unknown> | null {
  if (!isRecord(value)) {
    return null;
  }

  const localizedCandidate = value[locale] ?? value.en;
  if (isRecord(localizedCandidate)) {
    return localizedCandidate;
  }
  return value;
}

function isCmsConfigured(): boolean {
  return env.payloadEnabled && env.payloadServerBaseUrl.trim().length > 0;
}

function buildPayloadAuthHeaderCandidates(): PayloadAuthHeaders[] {
  const key = env.payloadApiKey.trim();
  if (!key) {
    return [{}];
  }

  if (env.payloadApiKeyHeaderMode === "bearer") {
    return [{ authorization: `Bearer ${key}` }];
  }
  if (env.payloadApiKeyHeaderMode === "payload-api-key") {
    return [{ payloadApiKey: key }];
  }
  if (env.payloadApiKeyHeaderMode === "legacy-users-api-key") {
    return [{ authorization: `users API-Key ${key}` }];
  }

  return [
    { authorization: `Bearer ${key}` },
    { payloadApiKey: key },
    { authorization: `users API-Key ${key}` },
  ];
}

function buildCollectionUrl(collection: string, query: URLSearchParams): string {
  const base = env.payloadServerBaseUrl.replace(/\/+$/, "");
  return `${base}/api/${collection}?${query.toString()}`;
}

async function queryPayloadDocs(
  collection: string,
  query: URLSearchParams,
  tags: string[],
): Promise<unknown[]> {
  if (!isCmsConfigured()) {
    return [];
  }

  const candidates = buildPayloadAuthHeaderCandidates();
  let lastErrorMessage = "payload fetch failed";

  for (const candidate of candidates) {
    const headers: HeadersInit = {};
    if (candidate.authorization) {
      headers.Authorization = candidate.authorization;
    }
    if (candidate.payloadApiKey) {
      headers["x-payload-api-key"] = candidate.payloadApiKey;
    }

    const response = await fetch(buildCollectionUrl(collection, query), {
      method: "GET",
      headers,
      next: {
        revalidate: CMS_REVALIDATE_SECONDS,
        tags,
      },
    });

    if (!response.ok) {
      lastErrorMessage = `payload fetch failed: ${response.status} ${response.statusText}`;
      const shouldTryNextCandidate = (response.status === 401 || response.status === 403) && candidates.length > 1;
      if (shouldTryNextCandidate) {
        continue;
      }
      throw new Error(lastErrorMessage);
    }

    const payload = (await response.json()) as PayloadListResponse;
    if (!Array.isArray(payload.docs)) {
      return [];
    }
    return payload.docs;
  }

  throw new Error(lastErrorMessage);
}

function mapSeoEntry(
  rawSeo: unknown,
  options: { locale: Locale; fallbackPath: string },
): SeoEntry | null {
  const { locale, fallbackPath } = options;
  const record = unwrapLocalizedObject(rawSeo, locale);
  if (!record) {
    return null;
  }

  const title = resolveLocalizedString(record.metaTitle, locale) ?? resolveLocalizedString(record.title, locale);
  const description =
    resolveLocalizedString(record.metaDescription, locale) ?? resolveLocalizedString(record.description, locale);
  const path = resolveLocalizedString(record.path, locale) ?? fallbackPath;
  const og = resolveLocalizedValue<Record<string, unknown>>(record.og, locale);
  const image =
    (og ? resolveLocalizedString(og.image, locale) : null) ?? resolveOgImage(record.ogImage, locale) ?? FALLBACK_OG_IMAGE;
  const keywords = resolveLocalizedStringArray(record.keywords, locale);

  if (!title || !description || keywords.length === 0) {
    return null;
  }

  return {
    title,
    description,
    keywords,
    path,
    image,
  };
}

/**
 * SEO 读取兼容策略：
 * - 新结构：`seoMeta`
 * - 旧结构：`seo`
 */
function resolveSeoPayload(record: Record<string, unknown>): unknown {
  return record.seoMeta ?? record.seo;
}

function mapBlogListItem(raw: unknown, locale: Locale): CmsBlogListItem | null {
  if (!isRecord(raw)) {
    return null;
  }
  const record = raw;

  const slug = resolveLocalizedString(record.slug, locale);
  const title = resolveLocalizedString(record.title, locale);
  const summary = resolveLocalizedString(record.summary, locale);
  const publishedAt = resolveLocalizedDateString(record.publishedAt, locale);
  if (!slug || !title || !summary || !publishedAt) {
    return null;
  }

  return {
    slug,
    title,
    summary,
    date: publishedAt.slice(0, 10),
    tags: resolveLocalizedStringArray(record.tags, locale),
  };
}

function mapBlogPost(raw: unknown, locale: Locale): CmsBlogPostViewModel | null {
  if (!isRecord(raw)) {
    return null;
  }
  const record = raw;

  const slug = resolveLocalizedString(record.slug, locale);
  const title = resolveLocalizedString(record.title, locale);
  const summary = resolveLocalizedString(record.summary, locale);
  const body = resolveLocalizedString(record.body, locale);
  const publishedAt = resolveLocalizedDateString(record.publishedAt, locale);

  if (!slug || !title || !summary || !body || !publishedAt) {
    return null;
  }

  const seo = mapSeoEntry(resolveSeoPayload(record), { locale, fallbackPath: `/blogs/${slug}` });
  if (!seo) {
    return null;
  }

  return {
    slug,
    title,
    summary,
    body,
    publishedAt,
    tags: resolveLocalizedStringArray(record.tags, locale),
    seo,
  };
}

function mapLocalizedCta(value: unknown, locale: Locale): { label?: string; href?: string } | null {
  const raw = resolveLocalizedValue<Record<string, unknown>>(value, locale);
  if (!raw || !isRecord(raw)) {
    return null;
  }

  const label = resolveLocalizedString(raw.label, locale) ?? undefined;
  const href = resolveLocalizedString(raw.href, locale) ?? undefined;
  if (!label && !href) {
    return null;
  }
  return { label, href };
}

function mapFaqItem(raw: unknown, locale: Locale): V0FaqEntry | null {
  if (!isRecord(raw)) {
    return null;
  }
  const question = resolveLocalizedString(raw.question, locale);
  const answer = resolveLocalizedString(raw.answer, locale);
  if (!question || !answer) {
    return null;
  }
  return { question, answer };
}

function mapLocalizedFaq(value: unknown, locale: Locale): V0FaqEntry[] | undefined {
  const items = resolveLocalizedValue<unknown[]>(value, locale);
  if (!items || !Array.isArray(items)) {
    return undefined;
  }
  const mapped = items.map((item) => mapFaqItem(item, locale)).filter((item): item is V0FaqEntry => item !== null);
  return mapped.length > 0 ? mapped : undefined;
}

function mapPricingPlan(raw: unknown, locale: Locale): V0PricingPlan | null {
  if (!isRecord(raw)) {
    return null;
  }
  const name = resolveLocalizedString(raw.name, locale);
  const description = resolveLocalizedString(raw.description, locale);
  const features = resolveLocalizedStringArray(raw.features, locale);
  const cta = mapLocalizedCta(raw.cta, locale);
  const price = resolveLocalizedValue<Record<string, unknown>>(raw.price, locale);

  if (!name || !description || features.length === 0 || !cta?.label || !cta.href || !price || !isRecord(price)) {
    return null;
  }

  const monthly = Number(price.monthly);
  const yearly = Number(price.yearly);
  const unit = typeof price.unit === "string" ? price.unit : null;
  if (Number.isNaN(monthly) || Number.isNaN(yearly) || !unit) {
    return null;
  }

  return {
    name,
    description,
    price: {
      monthly,
      yearly,
      unit,
    },
    features,
    cta: {
      label: cta.label,
      href: cta.href,
    },
    highlighted: Boolean(raw.highlighted),
    badge: resolveLocalizedString(raw.badge, locale) ?? undefined,
  };
}

function mapLocalizedPricingPlans(value: unknown, locale: Locale): V0PricingPlan[] | undefined {
  const items = resolveLocalizedValue<unknown[]>(value, locale);
  if (!items || !Array.isArray(items)) {
    return undefined;
  }
  const mapped = items.map((item) => mapPricingPlan(item, locale)).filter((item): item is V0PricingPlan => item !== null);
  return mapped.length > 0 ? mapped : undefined;
}

function mapAnnouncementBar(raw: unknown, locale: Locale): CmsAnnouncementBar | null {
  const announcementRecord = resolveLocalizedValue<Record<string, unknown>>(raw, locale);
  if (!announcementRecord || !isRecord(announcementRecord)) {
    return null;
  }

  const enabled = Boolean(announcementRecord.enabled ?? announcementRecord.isEnabled);
  if (!enabled) {
    return null;
  }

  const text =
    resolveLocalizedString(announcementRecord.text, locale) ??
    resolveLocalizedString(announcementRecord.message, locale) ??
    resolveLocalizedString(announcementRecord.content, locale);
  if (!text) {
    return null;
  }

  const href = resolveLocalizedString(announcementRecord.href, locale) ?? undefined;
  const ctaLabel =
    resolveLocalizedString(announcementRecord.ctaLabel, locale) ??
    resolveLocalizedString(announcementRecord.label, locale) ??
    undefined;

  return {
    text,
    href,
    ctaLabel,
  };
}

function mapCampaignSlots(raw: unknown, locale: Locale): CmsOpsConfigViewModel["campaignSlots"] {
  const items = resolveLocalizedValue<unknown[]>(raw, locale);
  if (!Array.isArray(items)) {
    return [];
  }

  const mapped: CmsOpsConfigViewModel["campaignSlots"] = [];
  for (const item of items) {
    if (!isRecord(item)) {
      continue;
    }
    const slot = resolveLocalizedString(item.slot, locale);
    const title = resolveLocalizedString(item.title, locale);
    if (!slot || !title) {
      continue;
    }
    mapped.push({
      slot,
      enabled: Boolean(item.enabled),
      title,
      href: resolveLocalizedString(item.href, locale) ?? undefined,
    });
  }
  return mapped;
}

function mapKeywordSets(raw: unknown, locale: Locale): CmsOpsConfigViewModel["keywordSets"] {
  const items = resolveLocalizedValue<unknown[]>(raw, locale);
  if (!Array.isArray(items)) {
    return [];
  }

  return items
    .map((item) => {
      if (!isRecord(item)) {
        return null;
      }
      const key = resolveLocalizedString(item.key, locale);
      if (!key) {
        return null;
      }
      const values = resolveLocalizedStringArray(item.values, locale);
      return { key, values };
    })
    .filter((item): item is CmsOpsConfigViewModel["keywordSets"][number] => item !== null);
}

function mapRedirects(raw: unknown, locale: Locale): CmsOpsConfigViewModel["redirects"] {
  const items = resolveLocalizedValue<unknown[]>(raw, locale);
  if (!Array.isArray(items)) {
    return [];
  }

  return items
    .map((item) => {
      if (!isRecord(item)) {
        return null;
      }
      const source = resolveLocalizedString(item.source, locale);
      const destination = resolveLocalizedString(item.destination, locale);
      if (!source || !destination) {
        return null;
      }
      const statusCode = Number(item.statusCode) === 302 ? 302 : 301;
      return { source, destination, statusCode };
    })
    .filter((item): item is CmsOpsConfigViewModel["redirects"][number] => item !== null);
}

function mapExperiments(raw: unknown, locale: Locale): CmsOpsConfigViewModel["experiments"] {
  const items = resolveLocalizedValue<unknown[]>(raw, locale);
  if (!Array.isArray(items)) {
    return [];
  }

  const mapped: CmsOpsConfigViewModel["experiments"] = [];
  for (const item of items) {
    if (!isRecord(item)) {
      continue;
    }
    const key = resolveLocalizedString(item.key, locale);
    if (!key) {
      continue;
    }
    mapped.push({
      key,
      enabled: Boolean(item.enabled),
      variant: resolveLocalizedString(item.variant, locale) ?? undefined,
    });
  }
  return mapped;
}

async function querySingleton(
  collection: string,
  tags: string[],
): Promise<Record<string, unknown> | null> {
  const query = new URLSearchParams();
  query.set("limit", "1");
  query.set("locale", "all");
  query.set("fallback-locale", "none");
  query.set("where[_status][equals]", "published");

  const docs = await queryPayloadDocs(collection, query, tags);
  const first = docs[0];
  if (!first || typeof first !== "object" || Array.isArray(first)) {
    return null;
  }
  return first as Record<string, unknown>;
}

const getCachedHomeSeoDoc = unstable_cache(
  async () => querySingleton(env.payloadCollectionHomePage, ["cms:home", "cms:site"]),
  ["cms-payload-home-seo-doc"],
  { revalidate: CMS_REVALIDATE_SECONDS, tags: ["cms:home", "cms:site"] },
);

const getCachedPricingSeoDoc = unstable_cache(
  async () => querySingleton(env.payloadCollectionPricingPage, ["cms:pricing", "cms:site"]),
  ["cms-payload-pricing-seo-doc"],
  { revalidate: CMS_REVALIDATE_SECONDS, tags: ["cms:pricing", "cms:site"] },
);

const getCachedFaqSeoDoc = unstable_cache(
  async () => querySingleton(env.payloadCollectionFaqPage, ["cms:faq", "cms:site"]),
  ["cms-payload-faq-seo-doc"],
  { revalidate: CMS_REVALIDATE_SECONDS, tags: ["cms:faq", "cms:site"] },
);

const getCachedBlogsPageDoc = unstable_cache(
  async () => querySingleton(env.payloadCollectionBlogsPage, ["cms:blogs", "cms:site"]),
  ["cms-payload-blogs-page-doc"],
  { revalidate: CMS_REVALIDATE_SECONDS, tags: ["cms:blogs", "cms:site"] },
);

const getCachedOpsConfigDoc = unstable_cache(
  async () => querySingleton(env.payloadCollectionOpsConfig, ["cms:ops", "cms:site"]),
  ["cms-payload-ops-config-doc"],
  { revalidate: CMS_REVALIDATE_SECONDS, tags: ["cms:ops", "cms:site"] },
);

async function getToolLandingDoc(slug: string): Promise<Record<string, unknown> | null> {
  if (!isSupportedToolSlug(slug)) {
    return null;
  }

  const query = new URLSearchParams();
  query.set("limit", "1");
  query.set("locale", "all");
  query.set("fallback-locale", "none");
  query.set("where[_status][equals]", "published");
  query.set("where[toolSlug][equals]", slug);

  const docs = await queryPayloadDocs(env.payloadCollectionToolLandingPage, query, [`cms:tool:${slug}`, "cms:site"]);
  const first = docs[0];
  if (!first || typeof first !== "object" || Array.isArray(first)) {
    return null;
  }
  return first as Record<string, unknown>;
}

async function queryBlogPostDocs(tags: string[]): Promise<unknown[]> {
  const query = new URLSearchParams();
  query.set("limit", "200");
  query.set("sort", "-publishedAt");
  query.set("locale", "all");
  query.set("fallback-locale", "none");
  query.set("where[_status][equals]", "published");
  return queryPayloadDocs(env.payloadCollectionBlogPost, query, tags);
}

function findBlogPostBySlug(records: unknown[], slug: string, locale: Locale): CmsBlogPostViewModel | null {
  for (const raw of records) {
    const mapped = mapBlogPost(raw, locale);
    if (!mapped) {
      continue;
    }
    if (mapped.slug === slug) {
      return mapped;
    }
  }
  return null;
}

async function withFallback<T>(factory: () => Promise<T>, fallbackValue: T): Promise<T> {
  try {
    return await factory();
  } catch (error) {
    console.error("[payload-cms] query failed, fallback to code content", error);
    return fallbackValue;
  }
}

export async function getCmsHomeSeo(locale: Locale): Promise<SeoEntry | null> {
  return withFallback(async () => {
    const doc = await getCachedHomeSeoDoc();
    if (!doc) {
      return null;
    }
    return mapSeoEntry(resolveSeoPayload(doc), { locale, fallbackPath: "/" });
  }, null);
}

export async function getCmsHomeContent(locale: Locale): Promise<CmsHomeContentOverride | null> {
  return withFallback(async () => {
    const doc = await getCachedHomeSeoDoc();
    if (!doc) {
      return null;
    }

    const primaryCta = mapLocalizedCta(doc.primaryCta, locale) ?? undefined;
    const secondaryCta = mapLocalizedCta(doc.secondaryCta, locale) ?? undefined;

    const override: CmsHomeContentOverride = {
      badge: resolveLocalizedString(doc.badge, locale) ?? undefined,
      title: resolveLocalizedString(doc.title, locale) ?? undefined,
      description: resolveLocalizedString(doc.description, locale) ?? undefined,
      primaryCta,
      secondaryCta,
      bentoTitle: resolveLocalizedString(doc.bentoTitle, locale) ?? undefined,
      bentoDescription: resolveLocalizedString(doc.bentoDescription, locale) ?? undefined,
      toolSectionTitle: resolveLocalizedString(doc.toolSectionTitle, locale) ?? undefined,
      toolSectionDescription: resolveLocalizedString(doc.toolSectionDescription, locale) ?? undefined,
      examplesTitle: resolveLocalizedString(doc.examplesTitle, locale) ?? undefined,
      examplesDescription: resolveLocalizedString(doc.examplesDescription, locale) ?? undefined,
      finalTitle: resolveLocalizedString(doc.finalTitle, locale) ?? undefined,
      finalDescription: resolveLocalizedString(doc.finalDescription, locale) ?? undefined,
    };

    return Object.values(override).some((value) => value !== undefined) ? override : null;
  }, null);
}

export async function getCmsPricingSeo(locale: Locale): Promise<SeoEntry | null> {
  return withFallback(async () => {
    const doc = await getCachedPricingSeoDoc();
    if (!doc) {
      return null;
    }
    return mapSeoEntry(resolveSeoPayload(doc), { locale, fallbackPath: "/pricing" });
  }, null);
}

export async function getCmsPricingContent(locale: Locale): Promise<CmsPricingContentOverride | null> {
  return withFallback(async () => {
    const doc = await getCachedPricingSeoDoc();
    if (!doc) {
      return null;
    }

    const override: CmsPricingContentOverride = {
      badge: resolveLocalizedString(doc.badge, locale) ?? undefined,
      title: resolveLocalizedString(doc.title, locale) ?? undefined,
      description: resolveLocalizedString(doc.description, locale) ?? undefined,
      monthlyLabel: resolveLocalizedString(doc.monthlyLabel, locale) ?? undefined,
      yearlyLabel: resolveLocalizedString(doc.yearlyLabel, locale) ?? undefined,
      savingsLabel: resolveLocalizedString(doc.savingsLabel, locale) ?? undefined,
      note: resolveLocalizedString(doc.note, locale) ?? undefined,
      plans: mapLocalizedPricingPlans(doc.plans, locale),
      faqTitle: resolveLocalizedString(doc.faqTitle, locale) ?? undefined,
      faqDescription: resolveLocalizedString(doc.faqDescription, locale) ?? undefined,
      faq: mapLocalizedFaq(doc.faq, locale),
      finalTitle: resolveLocalizedString(doc.finalTitle, locale) ?? undefined,
      finalDescription: resolveLocalizedString(doc.finalDescription, locale) ?? undefined,
    };

    return Object.values(override).some((value) => value !== undefined) ? override : null;
  }, null);
}

export async function getCmsFaqSeo(locale: Locale): Promise<SeoEntry | null> {
  return withFallback(async () => {
    const doc = await getCachedFaqSeoDoc();
    if (!doc) {
      return null;
    }
    return mapSeoEntry(resolveSeoPayload(doc), { locale, fallbackPath: "/faq" });
  }, null);
}

export async function getCmsFaqContent(locale: Locale): Promise<CmsFaqContentOverride | null> {
  return withFallback(async () => {
    const doc = await getCachedFaqSeoDoc();
    if (!doc) {
      return null;
    }

    const override: CmsFaqContentOverride = {
      title: resolveLocalizedString(doc.title, locale) ?? undefined,
      subtitle: resolveLocalizedString(doc.subtitle, locale) ?? undefined,
      items: mapLocalizedFaq(doc.items, locale) ?? mapLocalizedFaq(doc.faq, locale),
    };
    return Object.values(override).some((value) => value !== undefined) ? override : null;
  }, null);
}

export async function getCmsBlogsPage(locale: Locale): Promise<CmsBlogsPageViewModel | null> {
  return withFallback(async () => {
    const [pageDoc, blogDocs] = await Promise.all([
      getCachedBlogsPageDoc(),
      queryBlogPostDocs(["cms:blogs", "cms:site"]),
    ]);
    if (!pageDoc) {
      return null;
    }

    const seo = mapSeoEntry(resolveSeoPayload(pageDoc), { locale, fallbackPath: "/blogs" });
    const badge = resolveLocalizedString(pageDoc.badge, locale);
    const title = resolveLocalizedString(pageDoc.title, locale);
    const description = resolveLocalizedString(pageDoc.description, locale);
    const featureCta = resolveLocalizedString(pageDoc.featureCta, locale);
    if (!seo || !badge || !title || !description || !featureCta) {
      return null;
    }

    const entries = blogDocs
      .map((item) => mapBlogListItem(item, locale))
      .filter((item): item is CmsBlogListItem => item !== null);

    return {
      seo,
      badge,
      title,
      description,
      featureCta,
      entries,
      story: null,
    };
  }, null);
}

export async function getCmsBlogPost(locale: Locale, slug: string): Promise<CmsBlogPostViewModel | null> {
  return withFallback(async () => {
    const docs = await queryBlogPostDocs([`cms:blog:${slug}`, "cms:blogs", "cms:site"]);
    return findBlogPostBySlug(docs, slug, locale);
  }, null);
}

export async function getCmsOpsConfig(locale: Locale): Promise<CmsOpsConfigViewModel | null> {
  return withFallback(async () => {
    const doc = await getCachedOpsConfigDoc();
    if (!doc) {
      return null;
    }

    /**
     * 兼容两类字段形态：
     * 1. 新模型：`hiddenToolSlugs` + `announcementBar`；
     * 2. 过渡模型：`announcement`、`announcementText` 等平铺字段。
     */
    const hiddenToolSlugs = sanitizeToolSlugList(doc.hiddenToolSlugs);
    const announcementBar =
      mapAnnouncementBar(doc.announcementBar, locale) ??
      mapAnnouncementBar(doc.announcement, locale) ??
      mapAnnouncementBar(
        {
          enabled: doc.announcementEnabled,
          text: doc.announcementText,
          href: doc.announcementHref,
          ctaLabel: doc.announcementCtaLabel,
        },
        locale,
      );
    const campaignSlots = mapCampaignSlots(doc.campaignSlots, locale);
    const keywordSets = mapKeywordSets(doc.keywordSets, locale);
    const redirects = mapRedirects(doc.redirects, locale);
    const experiments = mapExperiments(doc.experiments, locale);

    if (
      hiddenToolSlugs.length === 0 &&
      !announcementBar &&
      campaignSlots.length === 0 &&
      keywordSets.length === 0 &&
      redirects.length === 0 &&
      experiments.length === 0
    ) {
      return null;
    }

    return {
      hiddenToolSlugs,
      announcementBar,
      campaignSlots,
      keywordSets,
      redirects,
      experiments,
    };
  }, null);
}

export async function listCmsBlogPathsForSitemap(): Promise<string[]> {
  return withFallback(async () => {
    const docs = await queryBlogPostDocs(["cms:blogs", "cms:site"]);
    const slugs = docs
      .map((item) => mapBlogListItem(item, "en"))
      .filter((item): item is CmsBlogListItem => item !== null)
      .map((item) => item.slug);

    return Array.from(new Set(slugs.flatMap((slug) => enabledLocales.map((locale) => localizePath(locale, `/blogs/${slug}`)))));
  }, []);
}

export async function getCmsToolLandingSeo(locale: Locale, slug: string): Promise<SeoEntry | null> {
  return withFallback(async () => {
    const doc = await getToolLandingDoc(slug);
    if (!doc) {
      return null;
    }
    return mapSeoEntry(resolveSeoPayload(doc), { locale, fallbackPath: `/tools/${slug}` });
  }, null);
}

export async function getCmsToolLandingContent(
  locale: Locale,
  slug: string,
): Promise<CmsToolLandingContentOverride | null> {
  return withFallback(async () => {
    const doc = await getToolLandingDoc(slug);
    if (!doc) {
      return null;
    }
    const override: CmsToolLandingContentOverride = {
      title: resolveLocalizedString(doc.title, locale) ?? undefined,
      eyebrow: resolveLocalizedString(doc.eyebrow, locale) ?? undefined,
      executeHint: resolveLocalizedString(doc.executeHint, locale) ?? undefined,
      faq: mapLocalizedFaq(doc.faq, locale),
    };
    return Object.values(override).some((value) => value !== undefined) ? override : null;
  }, null);
}
