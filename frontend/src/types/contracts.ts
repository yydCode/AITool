export interface UserProfile {
  id: string;
  email: string;
  name: string;
  credits: number;
  plan: string;
  created_at: string;
}

export interface AuthPayload {
  email: string;
  password: string;
  name?: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: "bearer";
  user: UserProfile;
}

export interface ToolSummary {
  slug: string;
  name: string;
  description: string;
  category: string;
  is_active: boolean;
  sort_order: number;
}

export interface ToolDetail extends ToolSummary {
  input_schema: Record<string, unknown>;
  default_model: string;
}

export interface UsageRecord {
  id: string;
  tool_slug: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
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

export interface ToolExecuteRequest {
  input: {
    prompt: string;
  };
  model?: string;
}

export interface SSEStartEvent {
  request_id: string;
  tool_slug: string;
  model: string;
  started_at: string;
}

export interface SSEDeltaEvent {
  text: string;
  chunk_index: number;
}

export interface SSEDoneEvent {
  usage: {
    input_tokens: number;
    output_tokens: number;
    cost: number;
  };
  latency_ms: number;
  status: "success" | "error";
}

export interface SSEErrorEvent {
  code: string;
  message: string;
  request_id: string;
  status: "error";
}

export type SSEEvent =
  | { event: "start"; data: SSEStartEvent }
  | { event: "delta"; data: SSEDeltaEvent }
  | { event: "done"; data: SSEDoneEvent }
  | { event: "error"; data: SSEErrorEvent };
