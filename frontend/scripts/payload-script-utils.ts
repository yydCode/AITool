import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

type PayloadApiKeyHeaderMode = "auto" | "bearer" | "payload-api-key" | "legacy-users-api-key";

interface PayloadListResponse<TDoc> {
  docs?: TDoc[];
}

export interface PayloadDocument {
  id: string;
  [key: string]: unknown;
}

export interface PayloadScriptConfig {
  baseUrl: string;
  apiKey: string;
  apiKeyHeaderMode: PayloadApiKeyHeaderMode;
  collections: {
    siteSettings: string;
    homePage: string;
    pricingPage: string;
    faqPage: string;
    blogsPage: string;
    toolLandingPage: string;
    blogPost: string;
    opsConfig: string;
  };
}

function readHeaderMode(value: string | undefined): PayloadApiKeyHeaderMode {
  if (!value) {
    return "auto";
  }
  if (value === "bearer" || value === "payload-api-key" || value === "legacy-users-api-key" || value === "auto") {
    return value;
  }
  return "auto";
}

function parseEnvLine(line: string): [key: string, value: string] | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) {
    return null;
  }

  const index = trimmed.indexOf("=");
  if (index <= 0) {
    return null;
  }

  const key = trimmed.slice(0, index).trim();
  if (!key) {
    return null;
  }
  const rawValue = trimmed.slice(index + 1).trim();
  const unquoted = rawValue.replace(/^['"]|['"]$/g, "");
  return [key, unquoted];
}

/**
 * tsx 脚本不会自动读取 Next.js 的 `.env.local`，这里做一次轻量装载：
 * 1. 优先读取 `.env.local`，再读取 `.env`；
 * 2. 只在变量不存在时写入，避免覆盖用户在命令行显式传入的值。
 */
function hydrateEnvFromLocalFiles(): void {
  const envFiles = [".env.local", ".env"];
  const searchRoots = [process.cwd(), path.resolve(process.cwd(), "..")];

  for (const rootPath of searchRoots) {
    for (const fileName of envFiles) {
      const filePath = path.resolve(rootPath, fileName);
      if (!existsSync(filePath)) {
        continue;
      }

      const content = readFileSync(filePath, "utf-8");
      for (const line of content.split(/\r?\n/)) {
        const parsed = parseEnvLine(line);
        if (!parsed) {
          continue;
        }
        const [key, value] = parsed;
        if (process.env[key] === undefined) {
          process.env[key] = value;
        }
      }
    }
  }
}

export function loadPayloadScriptConfig(): PayloadScriptConfig {
  hydrateEnvFromLocalFiles();

  const baseUrl = (process.env.PAYLOAD_BASE_URL ?? "").trim();
  if (!baseUrl) {
    throw new Error("PAYLOAD_BASE_URL is required (set it in frontend/.env.local, repo .env, or current shell)");
  }

  return {
    baseUrl: baseUrl.replace(/\/+$/, ""),
    apiKey: (process.env.PAYLOAD_API_KEY ?? "").trim(),
    apiKeyHeaderMode: readHeaderMode(process.env.PAYLOAD_API_KEY_HEADER_MODE),
    collections: {
      siteSettings: process.env.PAYLOAD_COLLECTION_SITE_SETTINGS ?? "site-settings",
      homePage: process.env.PAYLOAD_COLLECTION_HOME_PAGE ?? "home-pages",
      pricingPage: process.env.PAYLOAD_COLLECTION_PRICING_PAGE ?? "pricing-pages",
      faqPage: process.env.PAYLOAD_COLLECTION_FAQ_PAGE ?? "faq-pages",
      blogsPage: process.env.PAYLOAD_COLLECTION_BLOGS_PAGE ?? "blogs-pages",
      toolLandingPage: process.env.PAYLOAD_COLLECTION_TOOL_LANDING_PAGE ?? "tool-landing-pages",
      blogPost: process.env.PAYLOAD_COLLECTION_BLOG_POST ?? "blog-posts",
      opsConfig: process.env.PAYLOAD_COLLECTION_OPS_CONFIG ?? "ops-configs",
    },
  };
}

function buildAuthHeaderCandidates(config: PayloadScriptConfig): HeadersInit[] {
  if (!config.apiKey) {
    return [{}];
  }
  if (config.apiKeyHeaderMode === "bearer") {
    return [{ Authorization: `Bearer ${config.apiKey}` }];
  }
  if (config.apiKeyHeaderMode === "payload-api-key") {
    return [{ "x-payload-api-key": config.apiKey }];
  }
  if (config.apiKeyHeaderMode === "legacy-users-api-key") {
    return [{ Authorization: `users API-Key ${config.apiKey}` }];
  }
  return [
    { Authorization: `Bearer ${config.apiKey}` },
    { "x-payload-api-key": config.apiKey },
    { Authorization: `users API-Key ${config.apiKey}` },
  ];
}

export function buildCollectionUrl(config: PayloadScriptConfig, collection: string, query?: URLSearchParams): string {
  const queryString = query ? `?${query.toString()}` : "";
  return `${config.baseUrl}/api/${collection}${queryString}`;
}

async function parseErrorMessage(response: Response): Promise<string> {
  const body = await response.text();
  return `${response.status} ${response.statusText}${body ? `: ${body}` : ""}`;
}

/**
 * 脚本场景也复用 API Key Header 兼容策略：
 * 1. `auto` 模式下按 Bearer -> x-payload-api-key -> legacy 顺序尝试；
 * 2. 收到 401/403 时自动切换下一个候选，降低联调阶段鉴权配置错误成本。
 */
export async function payloadFetch(
  config: PayloadScriptConfig,
  url: string,
  init: RequestInit,
): Promise<Response> {
  const headerCandidates = buildAuthHeaderCandidates(config);
  let lastError = "payload request failed";

  for (const candidateHeaders of headerCandidates) {
    const headers: HeadersInit = {
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
      ...candidateHeaders,
    };
    const response = await fetch(url, { ...init, headers });
    if (response.ok) {
      return response;
    }

    lastError = await parseErrorMessage(response);
    const shouldTryNextCandidate = (response.status === 401 || response.status === 403) && headerCandidates.length > 1;
    if (shouldTryNextCandidate) {
      continue;
    }
    throw new Error(lastError);
  }

  throw new Error(lastError);
}

export async function queryCollection<TDoc extends PayloadDocument>(
  config: PayloadScriptConfig,
  collection: string,
  query: URLSearchParams,
): Promise<TDoc[]> {
  const response = await payloadFetch(config, buildCollectionUrl(config, collection, query), { method: "GET" });
  const payload = (await response.json()) as PayloadListResponse<TDoc>;
  return Array.isArray(payload.docs) ? payload.docs : [];
}

export async function upsertSingleton(
  config: PayloadScriptConfig,
  collection: string,
  data: Record<string, unknown>,
  options?: { dryRun?: boolean; locale?: string },
): Promise<"created" | "updated"> {
  const listQuery = new URLSearchParams();
  listQuery.set("limit", "1");
  listQuery.set("locale", "all");
  const docs = await queryCollection<PayloadDocument>(config, collection, listQuery);
  const existing = docs[0];
  const writeQuery = new URLSearchParams();
  writeQuery.set("locale", options?.locale ?? "all");
  const writeQueryString = `?${writeQuery.toString()}`;

  if (options?.dryRun) {
    return existing ? "updated" : "created";
  }

  if (existing?.id) {
    await payloadFetch(config, `${config.baseUrl}/api/${collection}/${existing.id}${writeQueryString}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
    return "updated";
  }

  await payloadFetch(config, `${config.baseUrl}/api/${collection}${writeQueryString}`, {
    method: "POST",
    body: JSON.stringify(data),
  });
  return "created";
}

export async function upsertByField(
  config: PayloadScriptConfig,
  collection: string,
  field: string,
  value: string,
  data: Record<string, unknown>,
  options?: { locale?: string; dryRun?: boolean },
): Promise<"created" | "updated"> {
  const query = new URLSearchParams();
  query.set("limit", "1");
  query.set(`where[${field}][equals]`, value);
  query.set("locale", options?.locale ?? "en");

  const docs = await queryCollection<PayloadDocument>(config, collection, query);
  const existing = docs[0];

  if (options?.dryRun) {
    return existing ? "updated" : "created";
  }

  if (existing?.id) {
    const writeQuery = new URLSearchParams();
    /**
     * 批量写入多语言文档时必须显式指定 `locale=all`，否则 Payload 会按单语言解析，
     * 导致 localized 字段收到对象并触发 SQLite 绑定错误。
     */
    writeQuery.set("locale", options?.locale ?? "all");
    await payloadFetch(config, `${config.baseUrl}/api/${collection}/${existing.id}?${writeQuery.toString()}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
    return "updated";
  }

  const writeQuery = new URLSearchParams();
  writeQuery.set("locale", options?.locale ?? "all");
  await payloadFetch(config, `${config.baseUrl}/api/${collection}?${writeQuery.toString()}`, {
    method: "POST",
    body: JSON.stringify(data),
  });
  return "created";
}
