import { PUBLIC_IMAGE_TOOL_SLUGS } from "../payload.config.mjs";

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function nonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * 校验本地化 SEO 最低完整度：
 * - 至少要求 `en` 具备 title/description/path/ogImage/keywords。
 * - keywords 至少一个非空词条。
 */
function validateSeoEn(doc) {
  const seo = doc.seo;
  if (!isRecord(seo)) {
    return "missing seo";
  }

  const title = isRecord(seo.title) ? seo.title.en : undefined;
  const description = isRecord(seo.description) ? seo.description.en : undefined;
  const path = isRecord(seo.path) ? seo.path.en : undefined;
  const ogImage = isRecord(seo.ogImage) ? seo.ogImage.en : undefined;
  const keywords = isRecord(seo.keywords) ? seo.keywords.en : undefined;

  if (!nonEmptyString(title)) {
    return "seo.title.en is required";
  }
  if (!nonEmptyString(description)) {
    return "seo.description.en is required";
  }
  if (!nonEmptyString(path)) {
    return "seo.path.en is required";
  }
  if (!nonEmptyString(ogImage)) {
    return "seo.ogImage.en is required";
  }
  if (!Array.isArray(keywords) || keywords.filter((item) => nonEmptyString(item)).length === 0) {
    return "seo.keywords.en must contain at least one keyword";
  }

  return null;
}

function validateToolLanding(doc) {
  const baseError = validateSeoEn(doc);
  if (baseError) {
    return baseError;
  }

  if (!nonEmptyString(doc.toolSlug)) {
    return "toolSlug is required";
  }
  if (!PUBLIC_IMAGE_TOOL_SLUGS.includes(doc.toolSlug)) {
    return `toolSlug must be one of: ${PUBLIC_IMAGE_TOOL_SLUGS.join(", ")}`;
  }

  return null;
}

function validateBlogPost(doc) {
  const baseError = validateSeoEn(doc);
  if (baseError) {
    return baseError;
  }

  const slug = isRecord(doc.slug) ? doc.slug.en : doc.slug;
  if (!nonEmptyString(slug)) {
    return "slug.en is required";
  }

  return null;
}

function validateOpsConfig(doc) {
  const hiddenToolSlugs = Array.isArray(doc.hiddenToolSlugs) ? doc.hiddenToolSlugs : [];
  const invalidSlug = hiddenToolSlugs.find((item) => !PUBLIC_IMAGE_TOOL_SLUGS.includes(item));
  if (invalidSlug) {
    return `hiddenToolSlugs contains unsupported slug: ${invalidSlug}`;
  }

  if (doc.announcementBar !== undefined) {
    const announcementBar = doc.announcementBar;
    if (!isRecord(announcementBar)) {
      return "announcementBar must be an object";
    }

    if (announcementBar.text !== undefined) {
      if (!isRecord(announcementBar.text) || !nonEmptyString(announcementBar.text.en ?? "")) {
        return "announcementBar.text.en is required when announcementBar.text is provided";
      }
    }
  }

  if (doc.experiments !== undefined) {
    const experiments = doc.experiments;
    if (!Array.isArray(experiments)) {
      return "experiments must be an array";
    }
  }

  if (doc.campaignSlots !== undefined && !Array.isArray(doc.campaignSlots)) {
    return "campaignSlots must be an array";
  }

  if (doc.keywordSets !== undefined && !Array.isArray(doc.keywordSets)) {
    return "keywordSets must be an array";
  }

  if (doc.redirects !== undefined && !Array.isArray(doc.redirects)) {
    return "redirects must be an array";
  }

  return null;
}

const seoCollections = new Set([
  "home-pages",
  "pricing-pages",
  "faq-pages",
  "blogs-pages",
  "tool-landing-pages",
  "blog-posts",
]);

/**
 * 按 collection 进行最小业务约束校验。
 *
 * 注意：这里不是完整 CMS 规则引擎，只做当前阶段必须保障的“硬门槛”。
 */
export function validateDocument(collection, doc) {
  if (!isRecord(doc)) {
    return "document payload must be an object";
  }

  if (collection === "tool-landing-pages") {
    return validateToolLanding(doc);
  }

  if (collection === "blog-posts") {
    return validateBlogPost(doc);
  }

  if (collection === "ops-configs") {
    return validateOpsConfig(doc);
  }

  if (seoCollections.has(collection)) {
    return validateSeoEn(doc);
  }

  return null;
}
