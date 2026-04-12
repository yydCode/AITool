export type BackofficeRole = "owner" | "editor" | "analyst";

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
  operation: "create" | "draft_save" | "publish" | "rollback";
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
