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
