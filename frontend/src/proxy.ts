import createMiddleware from "next-intl/middleware";

import { routing } from "@/i18n/routing";

/**
 * Next.js 16 在 `src` 目录工程里会优先从 `src/proxy.ts` 读取路由中间层入口。
 *
 * 这里承载多语路由重写：
 * - 让默认语言无前缀路径（如 `/`、`/tools`）能落到默认 locale 页面；
 * - 让非默认语言按 `routing` 中定义的前缀规则生效；
 * - 排除 API、静态资源与 Next 内部路径，避免误匹配。
 */
export default createMiddleware(routing);

export const config = {
  matcher: ["/((?!api|trpc|_next|_vercel|.*\\..*).*)"],
};
