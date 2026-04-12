import { apiRequest } from "@/lib/api-client";
import type { MetricsDashboardDTO } from "@/types/metrics";
import type { Locale } from "@/types/marketing";

export async function fetchMetricsDashboard(token: string, locale: Locale): Promise<MetricsDashboardDTO> {
  return apiRequest<MetricsDashboardDTO>("/api/v1/metrics/dashboard", { method: "GET" }, token, locale);
}
