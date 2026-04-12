import { NextResponse } from "next/server";

import { env } from "@/config/env";

interface PayloadHealthProbeResult {
  ok: boolean;
  status?: number;
  statusText?: string;
  message?: string;
}

function buildAuthHeadersCandidates(): HeadersInit[] {
  const key = env.payloadApiKey.trim();
  if (!key) {
    return [{}];
  }

  if (env.payloadApiKeyHeaderMode === "bearer") {
    return [{ Authorization: `Bearer ${key}` }];
  }
  if (env.payloadApiKeyHeaderMode === "payload-api-key") {
    return [{ "x-payload-api-key": key }];
  }
  if (env.payloadApiKeyHeaderMode === "legacy-users-api-key") {
    return [{ Authorization: `users API-Key ${key}` }];
  }

  return [
    { Authorization: `Bearer ${key}` },
    { "x-payload-api-key": key },
    { Authorization: `users API-Key ${key}` },
  ];
}

async function probePayload(): Promise<PayloadHealthProbeResult> {
  if (!env.payloadEnabled) {
    return { ok: false, message: "PAYLOAD_ENABLED is false" };
  }
  if (!env.payloadServerBaseUrl.trim()) {
    return { ok: false, message: "PAYLOAD_INTERNAL_BASE_URL/PAYLOAD_BASE_URL is empty" };
  }

  const probeUrl = `${env.payloadServerBaseUrl.replace(/\/+$/, "")}/api/${env.payloadCollectionHomePage}?limit=1`;
  const headersCandidates = buildAuthHeadersCandidates();
  let lastStatus: number | undefined;
  let lastStatusText: string | undefined;

  for (const headers of headersCandidates) {
    const response = await fetch(probeUrl, {
      method: "GET",
      headers,
      cache: "no-store",
    });
    if (response.ok) {
      return {
        ok: true,
        status: response.status,
        statusText: response.statusText,
      };
    }
    lastStatus = response.status;
    lastStatusText = response.statusText;
    const shouldRetry = (response.status === 401 || response.status === 403) && headersCandidates.length > 1;
    if (shouldRetry) {
      continue;
    }
    break;
  }

  return {
    ok: false,
    status: lastStatus,
    statusText: lastStatusText,
    message: "Payload API probe failed",
  };
}

/**
 * 用于联调阶段快速判断 CMS 可用性：
 * - 是否开启配置
 * - 是否可访问 Payload API
 * - 鉴权 header 模式是否匹配
 */
export async function GET(): Promise<NextResponse> {
  const probe = await probePayload();
  return NextResponse.json(
    {
      configured: env.payloadEnabled && Boolean(env.payloadBaseUrl.trim()),
      payloadBaseUrl: env.payloadBaseUrl,
      payloadServerBaseUrl: env.payloadServerBaseUrl,
      studioMode: env.payloadStudioMode,
      apiKeyHeaderMode: env.payloadApiKeyHeaderMode,
      collections: {
        home: env.payloadCollectionHomePage,
        pricing: env.payloadCollectionPricingPage,
        faq: env.payloadCollectionFaqPage,
        blogs: env.payloadCollectionBlogsPage,
        toolLanding: env.payloadCollectionToolLandingPage,
        blogPost: env.payloadCollectionBlogPost,
        opsConfig: env.payloadCollectionOpsConfig,
      },
      probe,
    },
    { status: probe.ok ? 200 : 503 },
  );
}
