import { apiRequest } from "@/lib/api-client";
import type {
  CheckoutSessionRequest,
  CheckoutSessionResponse,
  PortalSessionRequest,
  PortalSessionResponse,
  SubscriptionSnapshot,
} from "@/types/contracts";
import type { Locale } from "@/types/marketing";

/**
 * 计费域服务封装。
 *
 * 约束说明：
 * 1. 所有请求都必须携带登录态 token，避免匿名触发计费接口；
 * 2. 前端只负责拿到跳转 URL，真实支付与订阅状态以后端账本为准。
 */
export async function createCheckoutSession(
  payload: CheckoutSessionRequest,
  token: string,
  locale: Locale,
): Promise<CheckoutSessionResponse> {
  return apiRequest<CheckoutSessionResponse>(
    "/api/v1/billing/checkout",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    token,
    locale,
  );
}

export async function createPortalSession(
  payload: PortalSessionRequest,
  token: string,
  locale: Locale,
): Promise<PortalSessionResponse> {
  return apiRequest<PortalSessionResponse>(
    "/api/v1/billing/portal",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    token,
    locale,
  );
}

export async function fetchSubscriptionSnapshot(token: string, locale: Locale): Promise<SubscriptionSnapshot> {
  return apiRequest<SubscriptionSnapshot>("/api/v1/billing/subscription", { method: "GET" }, token, locale);
}
