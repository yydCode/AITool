export type BackofficeRole = "admin";

export interface BackofficeMeta {
  request_id: string;
  action_id: string;
  operator: string;
  timestamp: string;
  audit_ref: string | null;
}

export interface BackofficeEnvelope<TData> {
  data: TData;
  meta: BackofficeMeta;
}

export interface BackofficeOverviewMetricsDTO {
  registered: number;
  activated: number;
  paid: number;
  repurchased: number;
}

export interface BackofficeRecentAuditItemDTO {
  id: string;
  action: string;
  resource_type: string;
  resource_id: string | null;
  user_id: string | null;
  created_at: string;
}

export interface BackofficeOverviewDTO {
  role: BackofficeRole;
  metrics: BackofficeOverviewMetricsDTO;
  recent_audits: BackofficeRecentAuditItemDTO[];
}

export interface BackofficeContentDocDTO {
  id: string;
  collection: string;
  status: string | null;
  title: string | null;
  slug: string | null;
  updated_at: string | null;
  created_at: string | null;
}

export interface BackofficeContentListDTO {
  collection: string;
  items: BackofficeContentDocDTO[];
  total: number;
  page: number;
  page_size: number;
}

export interface BackofficeContentDetailDTO {
  id: string;
  collection: string;
  data: Record<string, unknown>;
}

export interface BackofficePublishResultDTO {
  id: string;
  collection: string;
  operation: "create" | "draft_save" | "publish" | "rollback" | "reorder";
  status: string;
}

export interface BackofficeOpsConfigDTO {
  id: string | null;
  collection: string;
  data: Record<string, unknown>;
}

export interface BackofficeBillingAnalyticsDTO {
  metrics: BackofficeOverviewMetricsDTO;
  subscription: Record<string, unknown>;
  recent_credit_ledger: Array<Record<string, unknown>>;
  recent_usage: Array<Record<string, unknown>>;
}

export interface BackofficeComplianceTicketDTO {
  ticket_id: string;
  status: string;
  message: string;
}

export interface BackofficeAuditLogDTO {
  id: string;
  user_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  detail: Record<string, unknown>;
  created_at: string;
}

export interface BackofficeAuditListDTO {
  items: BackofficeAuditLogDTO[];
  total: number;
  page: number;
  page_size: number;
}

export interface BackofficeRoleAssignmentDTO {
  id: string;
  email: string;
  name: string;
  role: BackofficeRole;
  raw_cms_role: string;
  backoffice_enabled: boolean;
  last_backoffice_login_at: string | null;
}

export interface BackofficeAccessListDTO {
  items: BackofficeRoleAssignmentDTO[];
  total: number;
  page: number;
  page_size: number;
}

export interface BackofficeVersionItemDTO {
  id: string;
  updated_at: string | null;
  status: string | null;
  version_data: Record<string, unknown>;
}

export interface BackofficeVersionListDTO {
  collection: string;
  doc_id: string;
  items: BackofficeVersionItemDTO[];
}

export type BackofficeContentCollection =
  | "home-pages"
  | "pricing-pages"
  | "faq-pages"
  | "blogs-pages"
  | "tool-landing-pages"
  | "blog-posts";

export interface BackofficeSeoEntryDTO {
  id: string;
  entity_type: string;
  entity_id: string;
  locale: string;
  meta_title: string;
  meta_description: string;
  canonical_url: string | null;
  robots_index: boolean;
  robots_follow: boolean;
  og_title: string | null;
  og_description: string | null;
  og_image_asset_id: string | null;
  twitter_card: string | null;
  json_ld: Record<string, unknown> | null;
  status: string;
  updated_by: string | null;
  published_by: string | null;
  published_at: string | null;
  created_at: string;
}

export interface BackofficeSeoEntityListDTO {
  items: BackofficeSeoEntryDTO[];
  total: number;
  page: number;
  page_size: number;
}

export interface BackofficeSeoEntityDetailDTO {
  entity_type: string;
  entity_id: string;
  entries: BackofficeSeoEntryDTO[];
}

export interface BackofficeSeoVersionItemDTO {
  id: string;
  locale: string;
  version: number;
  snapshot: Record<string, unknown>;
  created_at: string;
  created_by: string | null;
}

export interface BackofficeSeoVersionListDTO {
  entity_type: string;
  entity_id: string;
  items: BackofficeSeoVersionItemDTO[];
}

export interface BackofficeSeoValidationIssueDTO {
  code: string;
  level: "error" | "warning";
  field: string;
  message: string;
}

export interface BackofficeSeoValidateResultDTO {
  passed: boolean;
  issues: BackofficeSeoValidationIssueDTO[];
}

export interface BackofficeProductCatalogDTO {
  id: string;
  tool_slug: string;
  display_name: string;
  summary: string;
  status: string;
  sort_order: number;
  entry_strategy: string;
  icon_asset_id: string | null;
  default_locale: string;
  updated_by: string | null;
  published_at: string | null;
  created_at: string;
}

export interface BackofficeProductListDTO {
  items: BackofficeProductCatalogDTO[];
  total: number;
  page: number;
  page_size: number;
}

export interface BackofficeProductReorderItemDTO {
  tool_slug: string;
  sort_order: number;
}

export interface BackofficeRuntimeConfigDTO {
  id: string;
  tool_slug: string;
  primary_provider: string;
  primary_model: string;
  fallback_provider: string | null;
  fallback_model: string | null;
  timeout_seconds: number;
  retry_policy: Record<string, unknown>;
  cost_guardrail: Record<string, unknown>;
  status: string;
  updated_by: string | null;
  published_by: string | null;
  published_at: string | null;
  created_at: string;
}

export interface BackofficeRuntimeConfigListDTO {
  items: BackofficeRuntimeConfigDTO[];
  total: number;
  page: number;
  page_size: number;
}

export interface BackofficeRuntimeConfigVersionItemDTO {
  id: string;
  version: number;
  snapshot: Record<string, unknown>;
  created_at: string;
  created_by: string | null;
}

export interface BackofficeRuntimeConfigVersionListDTO {
  tool_slug: string;
  items: BackofficeRuntimeConfigVersionItemDTO[];
}
