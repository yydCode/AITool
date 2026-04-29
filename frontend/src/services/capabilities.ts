import { apiRequest, ApiError, type ApiFetchOptions } from "@/lib/api-client";
import type { CapabilityDetail, CapabilitySummary } from "@/types/contracts";
import type { Locale } from "@/types/marketing";

export const FALLBACK_CAPABILITIES: CapabilityDetail[] = [
  {
    slug: "generate",
    name: "Generate",
    description: "Generate product hero visuals, ecommerce scenes, and marketing images from prompts or references.",
    category: "image",
    mode: "generate",
    is_active: true,
    sort_order: 1,
    input_schema: {},
    ui_schema: { workspace_mode: "generate" },
    default_model: "gpt-image-2-official",
  },
  {
    slug: "edit",
    name: "Edit",
    description: "Edit the background, style, framing, or visual direction while preserving the core subject.",
    category: "image",
    mode: "edit",
    is_active: true,
    sort_order: 2,
    input_schema: {},
    ui_schema: { workspace_mode: "edit" },
    default_model: "gpt-image-2-official",
  },
  {
    slug: "repair",
    name: "Repair",
    description: "Repair or remove local regions with mask-based cleanup, inpainting, and overlay removal.",
    category: "image",
    mode: "repair",
    is_active: true,
    sort_order: 3,
    input_schema: {},
    ui_schema: { workspace_mode: "repair" },
    default_model: "gpt-image-2-official",
  },
];

export const FALLBACK_CAPABILITY_MAP = new Map(FALLBACK_CAPABILITIES.map((capability) => [capability.slug, capability]));

const PUBLIC_CAPABILITIES_FETCH_OPTIONS: ApiFetchOptions = {
  cache: "force-cache",
  next: {
    revalidate: 300,
    tags: ["public-capabilities"],
  },
};

/**
 * 当前公开能力组已经固定为 `generate / edit / repair`，因此前端需要一个稳定的
 * 本地读模型，保证 SSR、营销页和 UI 回归不会被后端短暂不可用拖挂。
 */
export function getFallbackCapabilities(): CapabilitySummary[] {
  return FALLBACK_CAPABILITIES.map((capability) => ({
    slug: capability.slug,
    name: capability.name,
    description: capability.description,
    category: capability.category,
    mode: capability.mode,
    is_active: capability.is_active,
    sort_order: capability.sort_order,
  }));
}

export async function fetchCapabilities(locale: Locale): Promise<CapabilitySummary[]> {
  try {
    return await apiRequest<CapabilitySummary[]>(
      "/api/v1/capabilities",
      { method: "GET" },
      undefined,
      locale,
      PUBLIC_CAPABILITIES_FETCH_OPTIONS,
    );
  } catch {
    return FALLBACK_CAPABILITIES;
  }
}

export async function fetchCapabilityDetail(slug: string, locale: Locale): Promise<CapabilityDetail> {
  const fallbackCapability = FALLBACK_CAPABILITY_MAP.get(slug) ?? FALLBACK_CAPABILITIES[0];
  try {
    return await apiRequest<CapabilityDetail>(
      `/api/v1/capabilities/${slug}`,
      { method: "GET" },
      undefined,
      locale,
      PUBLIC_CAPABILITIES_FETCH_OPTIONS,
    );
  } catch {
    return fallbackCapability;
  }
}

export async function fetchCapabilityDetailOrNull(slug: string, locale: Locale): Promise<CapabilityDetail | null> {
  const fallbackCapability = FALLBACK_CAPABILITY_MAP.get(slug) ?? null;
  try {
    return await apiRequest<CapabilityDetail>(
      `/api/v1/capabilities/${slug}`,
      { method: "GET" },
      undefined,
      locale,
      PUBLIC_CAPABILITIES_FETCH_OPTIONS,
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return fallbackCapability;
    }
    return fallbackCapability;
  }
}
