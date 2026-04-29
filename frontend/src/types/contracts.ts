export interface UserProfile {
  id: string;
  email: string;
  name: string;
  credits: number;
  plan: string;
  cms_role: string;
  backoffice_enabled: boolean;
  created_at: string;
}

export interface AuthPayload {
  email: string;
  password: string;
  name?: string;
}

export interface RefreshTokenRequest {
  refresh_token: string;
  device_id: string;
}

export interface LogoutRequest {
  refresh_token: string;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  token_type: "bearer";
  user: UserProfile;
}

export type BillingProduct = "subscription_pro" | "credit_pack_small";

export interface CheckoutSessionRequest {
  product: BillingProduct;
  success_url: string;
  cancel_url: string;
}

export interface CheckoutSessionResponse {
  session_id: string;
  checkout_url: string;
}

export interface PortalSessionRequest {
  return_url: string;
}

export interface PortalSessionResponse {
  portal_url: string;
}

export interface SubscriptionSnapshot {
  plan_code: string;
  status: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
}

export interface ToolSummary {
  slug: string;
  name: string;
  description: string;
  category: string;
  mode: string;
  is_active: boolean;
  sort_order: number;
}

export interface ToolDetail extends ToolSummary {
  input_schema: Record<string, unknown>;
  default_model: string;
}

export interface CapabilitySummary {
  slug: string;
  name: string;
  description: string;
  category: string;
  mode: string;
  is_active: boolean;
  sort_order: number;
}

export interface CapabilityDetail extends CapabilitySummary {
  input_schema: Record<string, unknown>;
  ui_schema: Record<string, unknown>;
  default_model: string;
}

export interface UsageRecord {
  id: string;
  tool_slug: string | null;
  capability_slug?: string | null;
  provider: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  image_count: number;
  resolution: string | null;
  routing_mode: string;
  cost: number;
  latency_ms: number;
  status: string;
  request_id: string;
  created_at: string;
}

export interface UsageListResponse {
  items: UsageRecord[];
  total: number;
}

export interface ToolAssetInput {
  url: string;
  mime_type?: string;
  filename?: string;
  width?: number;
  height?: number;
  size_bytes?: number;
}

export interface ToolAsset extends ToolAssetInput {
  role: "input" | "mask" | "output";
}

export interface ToolExecuteRequest {
  input: {
    prompt?: string;
    negative_prompt?: string;
    input_asset?: ToolAssetInput;
    mask_asset?: ToolAssetInput;
    reference_assets?: ToolAssetInput[];
    tool_options?: Record<string, unknown>;
  };
  model?: string;
}

export interface SSEStartEvent {
  request_id: string;
  tool_slug?: string | null;
  capability_slug?: string | null;
  model: string;
  started_at: string;
}

export interface SSEProgressEvent {
  job_id: string;
  capability_slug: string;
  request_id: string;
  status: string;
  provider_task_id?: string | null;
}

export interface SSEDeltaEvent {
  text: string;
  chunk_index: number;
}

export interface SSEDoneEvent {
  usage: {
    input_tokens: number;
    output_tokens: number;
    image_count: number;
    resolution: string | null;
    cost: number;
  };
  latency_ms: number;
  status: "success" | "error";
  output_assets: ToolAsset[];
  provider_trace?: {
    provider: "apimart" | "bytedance" | "fal" | "openrouter";
    provider_model: string;
    routing_mode: "primary" | "fallback" | "benchmark";
  } | null;
}

export interface SSEErrorEvent {
  code: string;
  message: string;
  request_id: string;
  status: "error";
}

export type SSEEvent =
  | { event: "start"; data: SSEStartEvent }
  | { event: "progress"; data: SSEProgressEvent }
  | { event: "delta"; data: SSEDeltaEvent }
  | { event: "done"; data: SSEDoneEvent }
  | { event: "error"; data: SSEErrorEvent };

export interface JobCreateResponse {
  id: string;
  capability_slug: string;
  status: string;
  request_id: string;
}
