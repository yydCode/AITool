import { apiRequest } from "@/lib/api-client";
import { env } from "@/config/env";
import { ToolDetail, ToolSummary } from "@/types/contracts";

const FALLBACK_TOOL: ToolDetail = {
  slug: "text-generator",
  name: "文本生成",
  description: "输入提示词并获得流式文本输出。",
  category: "text",
  is_active: true,
  sort_order: 1,
  input_schema: {
    type: "object",
    required: ["prompt"],
    properties: {
      prompt: { type: "string", description: "文本提示词" },
    },
  },
  default_model: "gpt-5.4",
};

export async function fetchTools(): Promise<ToolSummary[]> {
  if (!env.apiBaseUrl) {
    return [FALLBACK_TOOL];
  }
  try {
    return await apiRequest<ToolSummary[]>("/api/v1/tools", { method: "GET" });
  } catch {
    return [FALLBACK_TOOL];
  }
}

export async function fetchToolDetail(slug: string): Promise<ToolDetail> {
  if (!env.apiBaseUrl) {
    return FALLBACK_TOOL;
  }
  try {
    return await apiRequest<ToolDetail>(`/api/v1/tools/${slug}`, { method: "GET" });
  } catch {
    return FALLBACK_TOOL;
  }
}
