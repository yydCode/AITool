"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { useAdminAuth } from "@/hooks/use-admin-auth";
import { localizePath } from "@/lib/i18n";
import type { Locale } from "@/types/marketing";

interface AdminAuthGuardProps {
  children: React.ReactNode;
  locale: Locale;
}

/**
 * 后台认证守卫。
 *
 * 设计说明:
 * 1. `/backoffice` 全链路强制依赖后台独立登录态;
 * 2. 未登录时跳转到 `/backoffice/login` 并保留 returnUrl;
 * 3. 保持与前台 `WorkspaceAuthGuard` 并行, 避免账号体系互相污染。
 */
export function AdminAuthGuard({ children, locale }: AdminAuthGuardProps) {
  const { profile, loading } = useAdminAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (loading) {
      return;
    }

    if (!profile) {
      const currentPath = pathname + (searchParams.toString() ? `?${searchParams.toString()}` : "");
      const loginPath = localizePath(locale, "/backoffice/login");
      const loginUrl = `${loginPath}?returnUrl=${encodeURIComponent(currentPath)}`;
      router.replace(loginUrl);
    }
  }, [profile, loading, router, locale, pathname, searchParams]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-sm text-[color:var(--v0-text-2)]">加载中...</div>
      </div>
    );
  }

  if (!profile) {
    return null;
  }

  return <>{children}</>;
}
