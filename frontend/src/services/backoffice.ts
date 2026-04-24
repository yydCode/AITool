import { apiRequest } from "@/lib/api-client";
import type {
  BackofficeAccessListDTO,
  BackofficeAuditListDTO,
  BackofficeBillingAnalyticsDTO,
  BackofficeComplianceTicketDTO,
  BackofficeContentCollection,
  BackofficeContentDetailDTO,
  BackofficeContentListDTO,
  BackofficeEnvelope,
  BackofficeOpsConfigDTO,
  BackofficeOverviewDTO,
  BackofficePublishResultDTO,
  BackofficeRole,
  BackofficeRoleAssignmentDTO,
  BackofficeRuntimeConfigDTO,
  BackofficeRuntimeConfigListDTO,
  BackofficeRuntimeConfigVersionListDTO,
  BackofficeSeoEntityDetailDTO,
  BackofficeSeoEntityListDTO,
  BackofficeSeoValidateResultDTO,
  BackofficeSeoVersionListDTO,
  BackofficeProductCatalogDTO,
  BackofficeProductListDTO,
  BackofficeProductReorderItemDTO,
  BackofficeVersionListDTO,
} from "@/types/backoffice";
import type { Locale } from "@/types/marketing";

interface ListQuery {
  page?: number;
  page_size?: number;
}

function toQueryString(query: Record<string, string | number | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === "") {
      continue;
    }
    params.set(key, String(value));
  }
  return params.toString();
}

export async function fetchBackofficeOverview(token: string, locale: Locale): Promise<BackofficeEnvelope<BackofficeOverviewDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficeOverviewDTO>>("/api/v1/backoffice/overview", { method: "GET" }, token, locale);
}

export async function listBackofficeContent(
  token: string,
  locale: Locale,
  collection: BackofficeContentCollection,
  query: ListQuery,
): Promise<BackofficeEnvelope<BackofficeContentListDTO>> {
  const qs = toQueryString({ page: query.page ?? 1, page_size: query.page_size ?? 20 });
  return apiRequest<BackofficeEnvelope<BackofficeContentListDTO>>(
    `/api/v1/backoffice/content/${collection}?${qs}`,
    { method: "GET" },
    token,
    locale,
  );
}

export async function getBackofficeContentDoc(
  token: string,
  locale: Locale,
  collection: BackofficeContentCollection,
  docId: string,
): Promise<BackofficeEnvelope<BackofficeContentDetailDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficeContentDetailDTO>>(
    `/api/v1/backoffice/content/${collection}/${docId}`,
    { method: "GET" },
    token,
    locale,
  );
}

export async function saveBackofficeContentDraft(
  token: string,
  locale: Locale,
  collection: BackofficeContentCollection,
  data: Record<string, unknown>,
  docId?: string,
): Promise<BackofficeEnvelope<BackofficeContentDetailDTO>> {
  if (docId) {
    return apiRequest<BackofficeEnvelope<BackofficeContentDetailDTO>>(
      `/api/v1/backoffice/content/${collection}/${docId}/draft`,
      {
        method: "PATCH",
        body: JSON.stringify({ data }),
      },
      token,
      locale,
    );
  }

  return apiRequest<BackofficeEnvelope<BackofficeContentDetailDTO>>(
    `/api/v1/backoffice/content/${collection}/draft`,
    {
      method: "POST",
      body: JSON.stringify({ data }),
    },
    token,
    locale,
  );
}

export async function publishBackofficeContent(
  token: string,
  locale: Locale,
  collection: BackofficeContentCollection,
  docId: string,
): Promise<BackofficeEnvelope<BackofficePublishResultDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficePublishResultDTO>>(
    `/api/v1/backoffice/content/${collection}/${docId}/publish`,
    { method: "POST" },
    token,
    locale,
  );
}

export async function rollbackBackofficeContent(
  token: string,
  locale: Locale,
  collection: BackofficeContentCollection,
  docId: string,
  data: Record<string, unknown>,
): Promise<BackofficeEnvelope<BackofficePublishResultDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficePublishResultDTO>>(
    `/api/v1/backoffice/content/${collection}/${docId}/rollback`,
    {
      method: "POST",
      body: JSON.stringify({ data }),
    },
    token,
    locale,
  );
}

export async function listBackofficeVersions(
  token: string,
  locale: Locale,
  collection: BackofficeContentCollection,
  docId: string,
): Promise<BackofficeEnvelope<BackofficeVersionListDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficeVersionListDTO>>(
    `/api/v1/backoffice/content/${collection}/${docId}/versions`,
    { method: "GET" },
    token,
    locale,
  );
}

export async function fetchBackofficeOpsConfig(
  token: string,
  locale: Locale,
): Promise<BackofficeEnvelope<BackofficeOpsConfigDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficeOpsConfigDTO>>(
    "/api/v1/backoffice/ops-config",
    { method: "GET" },
    token,
    locale,
  );
}

export async function saveBackofficeOpsConfig(
  token: string,
  locale: Locale,
  data: Record<string, unknown>,
  publish: boolean,
): Promise<BackofficeEnvelope<BackofficeOpsConfigDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficeOpsConfigDTO>>(
    "/api/v1/backoffice/ops-config",
    {
      method: "PUT",
      body: JSON.stringify({ data, publish }),
    },
    token,
    locale,
  );
}

export async function fetchBackofficeBillingAnalytics(
  token: string,
  locale: Locale,
): Promise<BackofficeEnvelope<BackofficeBillingAnalyticsDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficeBillingAnalyticsDTO>>(
    "/api/v1/backoffice/billing-analytics",
    { method: "GET" },
    token,
    locale,
  );
}

export async function createBackofficeComplianceTicket(
  token: string,
  locale: Locale,
  action: "data_export" | "data_delete" | "key_rotate",
): Promise<BackofficeEnvelope<BackofficeComplianceTicketDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficeComplianceTicketDTO>>(
    "/api/v1/backoffice/compliance/tickets",
    {
      method: "POST",
      body: JSON.stringify({ action }),
    },
    token,
    locale,
  );
}

export async function listBackofficeAuditLogs(
  token: string,
  locale: Locale,
  query: ListQuery & { action?: string; user_id?: string },
): Promise<BackofficeEnvelope<BackofficeAuditListDTO>> {
  const qs = toQueryString({
    page: query.page ?? 1,
    page_size: query.page_size ?? 20,
    action: query.action,
    user_id: query.user_id,
  });

  return apiRequest<BackofficeEnvelope<BackofficeAuditListDTO>>(
    `/api/v1/backoffice/audit/logs?${qs}`,
    { method: "GET" },
    token,
    locale,
  );
}

export async function listBackofficeAccessUsers(
  token: string,
  locale: Locale,
  query: ListQuery & { keyword?: string },
): Promise<BackofficeEnvelope<BackofficeAccessListDTO>> {
  const qs = toQueryString({
    page: query.page ?? 1,
    page_size: query.page_size ?? 20,
    keyword: query.keyword,
  });

  return apiRequest<BackofficeEnvelope<BackofficeAccessListDTO>>(
    `/api/v1/backoffice/access/users?${qs}`,
    { method: "GET" },
    token,
    locale,
  );
}

export async function updateBackofficeAccessUser(
  token: string,
  locale: Locale,
  userId: string,
  payload: { role: BackofficeRole; backoffice_enabled: boolean },
): Promise<BackofficeEnvelope<BackofficeRoleAssignmentDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficeRoleAssignmentDTO>>(
    `/api/v1/backoffice/access/users/${userId}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    token,
    locale,
  );
}

export async function listBackofficeSeoEntities(
  token: string,
  locale: Locale,
  query: ListQuery & { entity_type?: string; status?: string; locale_code?: string; keyword?: string },
): Promise<BackofficeEnvelope<BackofficeSeoEntityListDTO>> {
  const qs = toQueryString({
    page: query.page ?? 1,
    page_size: query.page_size ?? 20,
    entity_type: query.entity_type,
    status: query.status,
    locale: query.locale_code,
    keyword: query.keyword,
  });

  return apiRequest<BackofficeEnvelope<BackofficeSeoEntityListDTO>>(
    `/api/v1/backoffice/seo/entities?${qs}`,
    { method: "GET" },
    token,
    locale,
  );
}

export async function getBackofficeSeoEntity(
  token: string,
  locale: Locale,
  entityType: string,
  entityId: string,
): Promise<BackofficeEnvelope<BackofficeSeoEntityDetailDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficeSeoEntityDetailDTO>>(
    `/api/v1/backoffice/seo/entities/${entityType}/${entityId}`,
    { method: "GET" },
    token,
    locale,
  );
}

export async function saveBackofficeSeoEntity(
  token: string,
  locale: Locale,
  entityType: string,
  entityId: string,
  payload: {
    locale: string;
    meta_title: string;
    meta_description: string;
    canonical_url?: string | null;
    robots_index?: boolean;
    robots_follow?: boolean;
    og_title?: string | null;
    og_description?: string | null;
    og_image_asset_id?: string | null;
    twitter_card?: string | null;
    json_ld?: Record<string, unknown> | null;
  },
): Promise<BackofficeEnvelope<BackofficeSeoEntityDetailDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficeSeoEntityDetailDTO>>(
    `/api/v1/backoffice/seo/entities/${entityType}/${entityId}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    },
    token,
    locale,
  );
}

export async function publishBackofficeSeoEntity(
  token: string,
  locale: Locale,
  entityType: string,
  entityId: string,
  payload: { locale?: string },
): Promise<BackofficeEnvelope<BackofficePublishResultDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficePublishResultDTO>>(
    `/api/v1/backoffice/seo/entities/${entityType}/${entityId}/publish`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    token,
    locale,
  );
}

export async function listBackofficeSeoVersions(
  token: string,
  locale: Locale,
  entityType: string,
  entityId: string,
  localeCode?: string,
): Promise<BackofficeEnvelope<BackofficeSeoVersionListDTO>> {
  const qs = toQueryString({ locale: localeCode });
  return apiRequest<BackofficeEnvelope<BackofficeSeoVersionListDTO>>(
    `/api/v1/backoffice/seo/entities/${entityType}/${entityId}/versions${qs ? `?${qs}` : ""}`,
    { method: "GET" },
    token,
    locale,
  );
}

export async function rollbackBackofficeSeoEntity(
  token: string,
  locale: Locale,
  entityType: string,
  entityId: string,
  payload: { locale: string; version: number },
): Promise<BackofficeEnvelope<BackofficeSeoEntityDetailDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficeSeoEntityDetailDTO>>(
    `/api/v1/backoffice/seo/entities/${entityType}/${entityId}/rollback`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    token,
    locale,
  );
}

export async function validateBackofficeSeo(
  token: string,
  locale: Locale,
  payload: {
    meta_title: string;
    meta_description: string;
    canonical_url?: string | null;
    robots_index?: boolean;
    robots_follow?: boolean;
  },
): Promise<BackofficeEnvelope<BackofficeSeoValidateResultDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficeSeoValidateResultDTO>>(
    "/api/v1/backoffice/seo/validate",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    token,
    locale,
  );
}

export async function bootstrapBackofficeSeoEntities(
  token: string,
  locale: Locale,
  payload: { overwrite?: boolean },
): Promise<BackofficeEnvelope<BackofficePublishResultDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficePublishResultDTO>>(
    "/api/v1/backoffice/seo/bootstrap",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    token,
    locale,
  );
}

export async function listBackofficeProducts(
  token: string,
  locale: Locale,
  query: ListQuery & { status?: string; keyword?: string },
): Promise<BackofficeEnvelope<BackofficeProductListDTO>> {
  const qs = toQueryString({
    page: query.page ?? 1,
    page_size: query.page_size ?? 20,
    status: query.status,
    keyword: query.keyword,
  });
  return apiRequest<BackofficeEnvelope<BackofficeProductListDTO>>(
    `/api/v1/backoffice/products?${qs}`,
    { method: "GET" },
    token,
    locale,
  );
}

export async function getBackofficeProduct(
  token: string,
  locale: Locale,
  toolSlug: string,
): Promise<BackofficeEnvelope<BackofficeProductCatalogDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficeProductCatalogDTO>>(
    `/api/v1/backoffice/products/${toolSlug}`,
    { method: "GET" },
    token,
    locale,
  );
}

export async function patchBackofficeProduct(
  token: string,
  locale: Locale,
  toolSlug: string,
  payload: {
    display_name?: string;
    summary?: string;
    status?: "draft" | "published" | "hidden";
    sort_order?: number;
    entry_strategy?: "workspace_only" | "legacy_redirect";
    icon_asset_id?: string | null;
    default_locale?: string;
  },
): Promise<BackofficeEnvelope<BackofficeProductCatalogDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficeProductCatalogDTO>>(
    `/api/v1/backoffice/products/${toolSlug}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    token,
    locale,
  );
}

export async function reorderBackofficeProducts(
  token: string,
  locale: Locale,
  items: BackofficeProductReorderItemDTO[],
): Promise<BackofficeEnvelope<BackofficePublishResultDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficePublishResultDTO>>(
    "/api/v1/backoffice/products/reorder",
    {
      method: "POST",
      body: JSON.stringify({ items }),
    },
    token,
    locale,
  );
}

export async function publishBackofficeProduct(
  token: string,
  locale: Locale,
  toolSlug: string,
): Promise<BackofficeEnvelope<BackofficePublishResultDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficePublishResultDTO>>(
    `/api/v1/backoffice/products/${toolSlug}/publish`,
    { method: "POST" },
    token,
    locale,
  );
}

export async function listBackofficeRuntimeConfigs(
  token: string,
  locale: Locale,
  query: ListQuery & { status?: string; keyword?: string },
): Promise<BackofficeEnvelope<BackofficeRuntimeConfigListDTO>> {
  const qs = toQueryString({
    page: query.page ?? 1,
    page_size: query.page_size ?? 20,
    status: query.status,
    keyword: query.keyword,
  });
  return apiRequest<BackofficeEnvelope<BackofficeRuntimeConfigListDTO>>(
    `/api/v1/backoffice/runtime-configs/tools?${qs}`,
    { method: "GET" },
    token,
    locale,
  );
}

export async function getBackofficeRuntimeConfig(
  token: string,
  locale: Locale,
  toolSlug: string,
): Promise<BackofficeEnvelope<BackofficeRuntimeConfigDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficeRuntimeConfigDTO>>(
    `/api/v1/backoffice/runtime-configs/tools/${toolSlug}`,
    { method: "GET" },
    token,
    locale,
  );
}

export async function saveBackofficeRuntimeConfig(
  token: string,
  locale: Locale,
  toolSlug: string,
  payload: {
    primary_provider: string;
    primary_model: string;
    fallback_provider?: string | null;
    fallback_model?: string | null;
    timeout_seconds?: number;
    retry_policy?: Record<string, unknown>;
    cost_guardrail?: Record<string, unknown>;
  },
): Promise<BackofficeEnvelope<BackofficeRuntimeConfigDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficeRuntimeConfigDTO>>(
    `/api/v1/backoffice/runtime-configs/tools/${toolSlug}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    },
    token,
    locale,
  );
}

export async function publishBackofficeRuntimeConfig(
  token: string,
  locale: Locale,
  toolSlug: string,
): Promise<BackofficeEnvelope<BackofficePublishResultDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficePublishResultDTO>>(
    `/api/v1/backoffice/runtime-configs/tools/${toolSlug}/publish`,
    { method: "POST" },
    token,
    locale,
  );
}

export async function listBackofficeRuntimeConfigVersions(
  token: string,
  locale: Locale,
  toolSlug: string,
): Promise<BackofficeEnvelope<BackofficeRuntimeConfigVersionListDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficeRuntimeConfigVersionListDTO>>(
    `/api/v1/backoffice/runtime-configs/tools/${toolSlug}/versions`,
    { method: "GET" },
    token,
    locale,
  );
}

export async function rollbackBackofficeRuntimeConfig(
  token: string,
  locale: Locale,
  toolSlug: string,
  version: number,
): Promise<BackofficeEnvelope<BackofficeRuntimeConfigDTO>> {
  return apiRequest<BackofficeEnvelope<BackofficeRuntimeConfigDTO>>(
    `/api/v1/backoffice/runtime-configs/tools/${toolSlug}/rollback`,
    {
      method: "POST",
      body: JSON.stringify({ version }),
    },
    token,
    locale,
  );
}
