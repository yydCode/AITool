import { apiRequest } from "@/lib/api-client";
import type { UsageListResponse } from "@/types/contracts";
import type { Locale } from "@/types/marketing";

export async function fetchAccountHistory(
  token: string,
  locale: Locale,
  limit = 10,
): Promise<UsageListResponse> {
  return apiRequest<UsageListResponse>(`/api/v1/users/me/history?limit=${limit}`, { method: "GET" }, token, locale);
}
