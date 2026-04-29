import { env } from "@/config/env";
import { apiRequest } from "@/lib/api-client";
import type { JobCreateResponse, ToolExecuteRequest } from "@/types/contracts";
import type { Locale } from "@/types/marketing";

export async function createJob(
  capabilitySlug: string,
  input: ToolExecuteRequest["input"],
  token: string,
  locale: Locale,
  model?: string,
): Promise<JobCreateResponse> {
  return apiRequest<JobCreateResponse>(
    "/api/v1/jobs",
    {
      method: "POST",
      body: JSON.stringify({
        capability_slug: capabilitySlug,
        input,
        model,
      }),
      headers: {
        "Content-Type": "application/json",
      },
    },
    token,
    locale,
  );
}

export function buildJobEventsUrl(jobId: string): string {
  return `${env.apiBaseUrl}/api/v1/jobs/${jobId}/events`;
}
