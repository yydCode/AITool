import { apiRequest } from "@/lib/api-client";
import type { CmsSsoBridgeResponse } from "@/types/contracts";
import type { Locale } from "@/types/marketing";

/**
 * CMS SSO bridge：把业务 JWT 换成 CMS 可消费的短时 token。
 */
export async function createCmsSsoBridge(token: string, locale: Locale): Promise<CmsSsoBridgeResponse> {
  return apiRequest<CmsSsoBridgeResponse>(
    "/api/v1/cms/sso/bridge",
    {
      method: "POST",
    },
    token,
    locale,
  );
}
