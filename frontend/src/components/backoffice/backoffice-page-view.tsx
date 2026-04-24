"use client";

import "@ant-design/v5-patch-for-react-19";
import { App } from "antd";

import { AdminAuthGuard } from "@/components/auth/admin-auth-guard";
import { BackofficeConsole } from "@/components/backoffice/backoffice-console";
import { AdminAuthProvider } from "@/hooks/use-admin-auth";
import type { Locale } from "@/types/marketing";

interface BackofficePageViewProps {
  locale: Locale;
}

/**
 * 后台控制台页面入口。
 *
 * 设计说明:
 * 1. `/backoffice` 使用后台独立认证上下文, 与前台登录态彻底隔离;
 * 2. 把复杂后台能力收敛到 `BackofficeConsole`, 保持路由层职责简单;
 * 3. 用 Ant Design `App` 承载全局消息与弹窗上下文, 统一交互反馈。
 */
export function BackofficePageView({ locale }: BackofficePageViewProps) {
  return (
    <AdminAuthProvider locale={locale}>
      <AdminAuthGuard locale={locale}>
        <App>
          <main className="min-h-screen">
            <BackofficeConsole locale={locale} />
          </main>
        </App>
      </AdminAuthGuard>
    </AdminAuthProvider>
  );
}
