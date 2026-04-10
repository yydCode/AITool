"use client";

import { useEffect } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { localizePath } from "@/lib/i18n";
import type { Locale } from "@/types/marketing";

interface WorkspaceAuthGuardProps {
  children: React.ReactNode;
  locale: Locale;
}

/**
 * 工作台认证守卫组件。
 *
 * 职责：
 * - 检查用户登录状态
 * - 未登录时重定向到登录页，并保留 returnUrl 参数
 * - 加载中显示骨架屏
 * - 已登录则渲染子组件
 */
export function WorkspaceAuthGuard({ children, locale }: WorkspaceAuthGuardProps) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (loading) {
      return;
    }

    if (!user) {
      // 构建登录 URL，保留当前路径作为 returnUrl
      const currentPath = pathname + (searchParams.toString() ? `?${searchParams.toString()}` : "");
      const loginPath = localizePath(locale, "/login");
      const loginUrl = `${loginPath}?returnUrl=${encodeURIComponent(currentPath)}`;
      router.replace(loginUrl);
    }
  }, [user, loading, router, locale, pathname, searchParams]);

  // 加载中显示骨架屏
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-sm text-[color:var(--v0-text-2)]">加载中...</div>
      </div>
    );
  }

  // 未登录不渲染内容（等待重定向）
  if (!user) {
    return null;
  }

  return <>{children}</>;
}
