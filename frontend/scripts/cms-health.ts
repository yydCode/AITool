import { buildCollectionUrl, loadPayloadScriptConfig, payloadFetch, type PayloadScriptConfig } from "./payload-script-utils";

interface HealthResult {
  collection: string;
  ok: boolean;
  status?: number;
  message?: string;
}

async function probeCollection(config: PayloadScriptConfig, collection: string): Promise<HealthResult> {
  const query = new URLSearchParams();
  query.set("limit", "1");
  query.set("locale", "all");
  query.set("fallback-locale", "none");

  try {
    const response = await payloadFetch(config, buildCollectionUrl(config, collection, query), { method: "GET" });
    return {
      collection,
      ok: true,
      status: response.status,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      collection,
      ok: false,
      message,
    };
  }
}

async function run(): Promise<void> {
  const config = loadPayloadScriptConfig();
  const collections = [
    config.collections.homePage,
    config.collections.pricingPage,
    config.collections.faqPage,
    config.collections.blogsPage,
    config.collections.toolLandingPage,
    config.collections.blogPost,
    config.collections.opsConfig,
  ];

  console.log(`[cms:health] Payload base URL: ${config.baseUrl}`);
  console.log(`[cms:health] API key mode: ${config.apiKeyHeaderMode}`);

  const results = await Promise.all(collections.map((collection) => probeCollection(config, collection)));
  for (const result of results) {
    if (result.ok) {
      console.log(`[cms:health] OK   ${result.collection} (${result.status})`);
    } else {
      console.log(`[cms:health] FAIL ${result.collection} (${result.message ?? "unknown error"})`);
    }
  }

  const hasFailure = results.some((item) => !item.ok);
  if (hasFailure) {
    process.exitCode = 1;
  }
}

run().catch((error: unknown) => {
  console.error("[cms:health] failed", error);
  process.exitCode = 1;
});
