import { createHmac, timingSafeEqual } from "node:crypto";

import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

import { env } from "@/config/env";
import { isSupportedToolSlug } from "@/lib/cms";

interface CmsWebhookPayload {
  _type?: string;
  type?: string;
  slug?: string | { current?: string };
  toolSlug?: string;
}

function getType(payload: CmsWebhookPayload): string {
  return (payload._type ?? payload.type ?? "").trim();
}

function getSlug(payload: CmsWebhookPayload): string | null {
  const raw = payload.slug;
  if (typeof raw === "string") {
    return raw.trim() || null;
  }
  if (raw && typeof raw === "object" && typeof raw.current === "string") {
    return raw.current.trim() || null;
  }
  if (typeof payload.toolSlug === "string") {
    return payload.toolSlug.trim() || null;
  }
  return null;
}

function normalizeType(rawType: string): string {
  return rawType.trim().toLowerCase().replace(/[_\s]+/g, "-");
}

function verifySignature(rawBody: string, signature: string): boolean {
  if (!env.cmsRevalidateSecret.trim()) {
    return false;
  }

  const digest = createHmac("sha256", env.cmsRevalidateSecret).update(rawBody).digest("hex");
  const incoming = signature.trim().toLowerCase();
  if (incoming.length !== digest.length) {
    return false;
  }
  return timingSafeEqual(Buffer.from(incoming), Buffer.from(digest));
}

function resolveTags(type: string, slug: string | null): string[] {
  const tags = new Set<string>(["cms:site"]);
  const normalizedType = normalizeType(type);
  const normalizedCollections = {
    siteSettings: normalizeType(env.payloadCollectionSiteSettings),
    homePage: normalizeType(env.payloadCollectionHomePage),
    pricingPage: normalizeType(env.payloadCollectionPricingPage),
    faqPage: normalizeType(env.payloadCollectionFaqPage),
    blogsPage: normalizeType(env.payloadCollectionBlogsPage),
    toolLandingPage: normalizeType(env.payloadCollectionToolLandingPage),
    blogPost: normalizeType(env.payloadCollectionBlogPost),
    opsConfig: normalizeType(env.payloadCollectionOpsConfig),
  } as const;

  if (
    normalizedType === "sitesettings" ||
    normalizedType === "site-settings" ||
    normalizedType === normalizedCollections.siteSettings
  ) {
    tags.add("cms:site");
  } else if (
    normalizedType === "homepage" ||
    normalizedType === "home-page" ||
    normalizedType === "home-pages" ||
    normalizedType === normalizedCollections.homePage
  ) {
    tags.add("cms:home");
  } else if (
    normalizedType === "pricingpage" ||
    normalizedType === "pricing-page" ||
    normalizedType === "pricing-pages" ||
    normalizedType === normalizedCollections.pricingPage
  ) {
    tags.add("cms:pricing");
  } else if (
    normalizedType === "faqpage" ||
    normalizedType === "faq-page" ||
    normalizedType === "faq-pages" ||
    normalizedType === normalizedCollections.faqPage
  ) {
    tags.add("cms:faq");
  } else if (
    normalizedType === "blogspage" ||
    normalizedType === "blogs-page" ||
    normalizedType === "blogs-pages" ||
    normalizedType === normalizedCollections.blogsPage
  ) {
    tags.add("cms:blogs");
  } else if (
    (normalizedType === "toollandingpage" ||
      normalizedType === "tool-landing-page" ||
      normalizedType === "tool-landing-pages" ||
      normalizedType === normalizedCollections.toolLandingPage) &&
    slug &&
    isSupportedToolSlug(slug)
  ) {
    tags.add(`cms:tool:${slug}`);
  } else if (
    normalizedType === "blogpost" ||
    normalizedType === "blog-post" ||
    normalizedType === "blog-posts" ||
    normalizedType === normalizedCollections.blogPost
  ) {
    tags.add("cms:blogs");
    if (slug) {
      tags.add(`cms:blog:${slug}`);
    }
  } else if (
    normalizedType === "opsconfig" ||
    normalizedType === "ops-config" ||
    normalizedType === "ops-configs" ||
    normalizedType === normalizedCollections.opsConfig
  ) {
    tags.add("cms:ops");
  }

  return Array.from(tags);
}

/**
 * CMS Webhook 重验证入口：
 * 1. 先对原始请求体做 HMAC 校验，避免被外部伪造刷新；
 * 2. 再根据内容类型精确刷新 tag，减少全站缓存抖动。
 */
export async function POST(request: Request): Promise<NextResponse> {
  const rawBody = await request.text();
  const signature = request.headers.get("x-cms-signature") ?? request.headers.get("x-signature") ?? "";

  if (!verifySignature(rawBody, signature)) {
    return NextResponse.json({ ok: false, message: "invalid signature" }, { status: 401 });
  }

  let payload: CmsWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as CmsWebhookPayload;
  } catch {
    return NextResponse.json({ ok: false, message: "invalid json body" }, { status: 400 });
  }

  const type = getType(payload);
  const slug = getSlug(payload);
  const tags = resolveTags(type, slug);

  for (const tag of tags) {
    revalidateTag(tag, "max");
  }

  return NextResponse.json({
    ok: true,
    type,
    slug,
    tags,
  });
}
