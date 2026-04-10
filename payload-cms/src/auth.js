import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * API 鉴权策略：
 * - 当 `PAYLOAD_API_KEY` 为空时，允许匿名访问（便于本地联调）；
 * - 配置后兼容三种 header 形态，和前端脚本保持一致。
 */
export function verifyApiKey(request, expectedApiKey) {
  if (!expectedApiKey) {
    return true;
  }

  const authorization = request.header("authorization") ?? "";
  const payloadApiKey = request.header("x-payload-api-key") ?? "";

  const candidates = [];
  if (authorization.toLowerCase().startsWith("bearer ")) {
    candidates.push(authorization.slice(7).trim());
  }
  if (authorization.toLowerCase().startsWith("users api-key ")) {
    candidates.push(authorization.slice("users api-key ".length).trim());
  }
  if (payloadApiKey.trim()) {
    candidates.push(payloadApiKey.trim());
  }

  return candidates.some((candidate) => safeCompare(candidate, expectedApiKey));
}

function safeCompare(left, right) {
  const leftBuffer = Buffer.from(String(left));
  const rightBuffer = Buffer.from(String(right));
  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }
  return timingSafeEqual(leftBuffer, rightBuffer);
}

/**
 * 后台 SSO token 校验：
 * token 结构为 `base64url(payload).hex(hmac)`。
 */
export function verifySsoToken(token, secret) {
  if (!secret || !token) {
    return null;
  }

  const [payloadEncoded, signature] = token.split(".");
  if (!payloadEncoded || !signature) {
    return null;
  }

  const expectedSignature = createHmac("sha256", secret).update(payloadEncoded).digest("hex");
  if (!safeCompare(signature, expectedSignature)) {
    return null;
  }

  try {
    const payloadJson = Buffer.from(payloadEncoded, "base64url").toString("utf-8");
    const payload = JSON.parse(payloadJson);
    if (!payload || typeof payload !== "object") {
      return null;
    }

    if (typeof payload.exp !== "number" || payload.exp * 1000 < Date.now()) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export function signAdminSession(payload, secret) {
  const payloadEncoded = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const signature = createHmac("sha256", secret).update(payloadEncoded).digest("hex");
  return `${payloadEncoded}.${signature}`;
}

export function verifyAdminSession(token, secret) {
  return verifySsoToken(token, secret);
}
