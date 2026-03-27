import { apiRequest, ApiError, type ApiFetchOptions } from "@/lib/api-client";
import { env } from "@/config/env";
import { filterPublicImageTools } from "@/lib/public-tools";
import { ToolDetail, ToolSummary } from "@/types/contracts";
import type { Locale } from "@/types/marketing";

const FALLBACK_TOOLS: ToolDetail[] = [
  {
    slug: "background-remover",
    name: "Background Remover",
    description: "Remove backgrounds from portraits and products with cleaner edges.",
    category: "image",
    mode: "image",
    is_active: true,
    sort_order: 1,
    input_schema: {
      type: "object",
      required: ["input_asset"],
      properties: {
        input_asset: { type: "object", description: "Source image asset" },
      },
    },
    default_model: "fal-ai/bria/background/remove",
  },
  {
    slug: "image-upscaler",
    name: "Image Upscaler",
    description: "Increase resolution and recover clarity for product, portrait, and campaign images.",
    category: "image",
    mode: "image",
    is_active: true,
    sort_order: 2,
    input_schema: {
      type: "object",
      required: ["input_asset"],
      properties: {
        input_asset: { type: "object", description: "Source image asset" },
        tool_options: { type: "object", properties: { scale: { type: "integer", enum: [2, 4] } } },
      },
    },
    default_model: "fal-ai/topaz/upscale/image",
  },
  {
    slug: "magic-eraser",
    name: "Magic Eraser",
    description: "Erase unwanted objects and reconstruct the scene naturally.",
    category: "image",
    mode: "image",
    is_active: true,
    sort_order: 3,
    input_schema: {
      type: "object",
      required: ["input_asset"],
      properties: {
        input_asset: { type: "object", description: "Source image asset" },
        prompt: { type: "string", description: "Describe what to remove" },
      },
    },
    default_model: "bytedance-image-edit",
  },
  {
    slug: "change-background",
    name: "Change Background",
    description: "Swap backgrounds for cleaner product shots and premium promo visuals.",
    category: "image",
    mode: "image",
    is_active: true,
    sort_order: 4,
    input_schema: {
      type: "object",
      required: ["input_asset"],
      properties: {
        input_asset: { type: "object", description: "Source image asset" },
        prompt: { type: "string", description: "Describe the target background" },
      },
    },
    default_model: "bytedance-image-edit",
  },
  {
    slug: "watermark-remover",
    name: "Watermark Remover",
    description: "Remove text or logo watermarks while preserving the rest of the image.",
    category: "image",
    mode: "image",
    is_active: true,
    sort_order: 5,
    input_schema: {
      type: "object",
      required: ["input_asset"],
      properties: {
        input_asset: { type: "object", description: "Source image asset" },
      },
    },
    default_model: "bytedance-image-edit",
  },
];

const FALLBACK_TOOL_MAP = new Map(FALLBACK_TOOLS.map((tool) => [tool.slug, tool]));

/**
 * 工具目录与工具详情都属于公开、低频变更的数据。
 *
 * 这里显式启用短周期缓存，避免 App Router 每次 SSR 都去同步等待后端 `/tools`
 * 响应，进而拖慢 `/` 与 `/tools` 的首屏 HTML 输出。
 */
const PUBLIC_TOOLS_FETCH_OPTIONS: ApiFetchOptions = {
  cache: "force-cache",
  next: {
    revalidate: 300,
    tags: ["public-tools"],
  },
};

function hasApiBaseUrl(): boolean {
  return Boolean(env.apiBaseUrl || env.internalApiBaseUrl);
}

export async function fetchTools(locale: Locale): Promise<ToolSummary[]> {
  if (!hasApiBaseUrl()) {
    return filterPublicImageTools(FALLBACK_TOOLS);
  }
  try {
    return filterPublicImageTools(
      await apiRequest<ToolSummary[]>("/api/v1/tools", { method: "GET" }, undefined, locale, PUBLIC_TOOLS_FETCH_OPTIONS),
    );
  } catch {
    return filterPublicImageTools(FALLBACK_TOOLS);
  }
}

export async function fetchToolDetail(slug: string, locale: Locale): Promise<ToolDetail> {
  const fallbackTool = FALLBACK_TOOL_MAP.get(slug) ?? FALLBACK_TOOLS[0];
  if (!hasApiBaseUrl()) {
    return fallbackTool;
  }
  try {
    return await apiRequest<ToolDetail>(`/api/v1/tools/${slug}`, { method: "GET" }, undefined, locale, PUBLIC_TOOLS_FETCH_OPTIONS);
  } catch {
    return fallbackTool;
  }
}

export async function fetchToolDetailOrNull(slug: string, locale: Locale): Promise<ToolDetail | null> {
  const fallbackTool = FALLBACK_TOOL_MAP.get(slug) ?? null;
  if (!hasApiBaseUrl()) {
    return fallbackTool;
  }

  try {
    return await apiRequest<ToolDetail>(`/api/v1/tools/${slug}`, { method: "GET" }, undefined, locale, PUBLIC_TOOLS_FETCH_OPTIONS);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return fallbackTool;
    }

    return fallbackTool;
  }
}
