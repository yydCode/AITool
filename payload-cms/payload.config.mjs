/**
 * Payload CMS 运行配置（仓库内可直接落地版本）。
 *
 * 说明：
 * 1. 这里保留了与前端/脚本一致的 collection slug，避免环境漂移。
 * 2. 由于当前阶段强调“仓库内闭环”，配置以 JSON API 兼容为优先，
 *    让 `cms:seed` / `cms:health` 可直接驱动。
 */

export const PUBLIC_IMAGE_TOOL_SLUGS = [
  "background-remover",
  "image-upscaler",
  "magic-eraser",
  "change-background",
  "watermark-remover",
];

export const SUPPORTED_LOCALES = ["en", "zh-CN", "fr", "es"];

export const payloadConfig = {
  port: Number.parseInt(process.env.PAYLOAD_PORT ?? "3011", 10),
  dataFilePath: process.env.PAYLOAD_DATA_FILE ?? ".data/payload-cms-data.json",
  apiKey: (process.env.PAYLOAD_API_KEY ?? "").trim(),
  adminSessionSecret: (process.env.PAYLOAD_ADMIN_SESSION_SECRET ?? process.env.PAYLOAD_SECRET ?? "change-this-admin-secret").trim(),
  adminSsoBridgeSecret: (process.env.PAYLOAD_ADMIN_SSO_BRIDGE_SECRET ?? "").trim(),
  frontendPublicUrl: (process.env.FRONTEND_PUBLIC_URL ?? "http://localhost:3010").trim(),
  publicServerUrl: (process.env.PAYLOAD_PUBLIC_SERVER_URL ?? "http://localhost:3011").trim(),
  locale: {
    defaultLocale: "en",
    supportedLocales: SUPPORTED_LOCALES,
  },
  collections: {
    siteSettings: "site-settings",
    homePage: "home-pages",
    pricingPage: "pricing-pages",
    faqPage: "faq-pages",
    blogsPage: "blogs-pages",
    toolLandingPage: "tool-landing-pages",
    blogPost: "blog-posts",
    opsConfig: "ops-configs",
  },
};

export default payloadConfig;
