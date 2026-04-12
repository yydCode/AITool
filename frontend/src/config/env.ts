function readBooleanEnv(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) {
    return fallback;
  }

  const normalized = value.trim().toLowerCase();
  if (normalized === "1" || normalized === "true" || normalized === "yes" || normalized === "on") {
    return true;
  }
  if (normalized === "0" || normalized === "false" || normalized === "no" || normalized === "off") {
    return false;
  }
  return fallback;
}

function readStringEnumEnv<T extends string>(value: string | undefined, allowed: readonly T[], fallback: T): T {
  if (value === undefined) {
    return fallback;
  }
  const normalized = value.trim();
  return (allowed.includes(normalized as T) ? (normalized as T) : fallback);
}

export const env = {
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? "",
  internalApiBaseUrl: process.env.INTERNAL_API_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? "",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3010",
  payloadEnabled: readBooleanEnv(process.env.PAYLOAD_ENABLED, false),
  payloadBaseUrl: process.env.PAYLOAD_BASE_URL ?? "",
  /**
   * 服务端读取 CMS 时优先使用内网地址：
   * - 容器内场景可指向 `http://payload-cms:3011`，避免 `localhost` 指到当前容器；
   * - 本地直跑未配置时回退到 `PAYLOAD_BASE_URL`，保证单机联调不受影响。
   */
  payloadServerBaseUrl: process.env.PAYLOAD_INTERNAL_BASE_URL ?? process.env.PAYLOAD_BASE_URL ?? "",
  payloadApiKey: process.env.PAYLOAD_API_KEY ?? "",
  payloadCollectionSiteSettings: process.env.PAYLOAD_COLLECTION_SITE_SETTINGS ?? "site-settings",
  payloadCollectionHomePage: process.env.PAYLOAD_COLLECTION_HOME_PAGE ?? "home-pages",
  payloadCollectionPricingPage: process.env.PAYLOAD_COLLECTION_PRICING_PAGE ?? "pricing-pages",
  payloadCollectionFaqPage: process.env.PAYLOAD_COLLECTION_FAQ_PAGE ?? "faq-pages",
  payloadCollectionBlogsPage: process.env.PAYLOAD_COLLECTION_BLOGS_PAGE ?? "blogs-pages",
  payloadCollectionToolLandingPage: process.env.PAYLOAD_COLLECTION_TOOL_LANDING_PAGE ?? "tool-landing-pages",
  payloadCollectionBlogPost: process.env.PAYLOAD_COLLECTION_BLOG_POST ?? "blog-posts",
  payloadCollectionOpsConfig: process.env.PAYLOAD_COLLECTION_OPS_CONFIG ?? "ops-configs",
  payloadApiKeyHeaderMode: readStringEnumEnv(
    process.env.PAYLOAD_API_KEY_HEADER_MODE,
    ["auto", "bearer", "payload-api-key", "legacy-users-api-key"] as const,
    "auto",
  ),
  payloadStudioMode: readStringEnumEnv(
    process.env.PAYLOAD_STUDIO_MODE,
    ["redirect", "embed"] as const,
    "redirect",
  ),
  cmsRevalidateSecret: process.env.CMS_REVALIDATE_SECRET ?? "",
};
