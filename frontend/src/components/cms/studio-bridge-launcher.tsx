"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { useAuth } from "@/hooks/use-auth";
import { localizePath } from "@/lib/i18n";
import { createCmsSsoBridge } from "@/services/cms";
import type { Locale } from "@/types/marketing";

interface StudioBridgeLauncherProps {
  locale: Locale;
  payloadBaseUrl: string;
}

/**
 * Studio SSO 客户端引导组件。
 *
 * 关键流程：
 * 1. 检查业务登录态；
 * 2. 调用后端 `/api/v1/cms/sso/bridge` 获取短时 token；
 * 3. 跳转到 CMS `/admin?token=...`，由 CMS 侧完成会话落地。
 */
export function StudioBridgeLauncher({ locale, payloadBaseUrl }: StudioBridgeLauncherProps) {
  const auth = useAuth();
  const [error, setError] = useState<string | null>(null);

  const returnUrl = useMemo(() => localizePath(locale, "/studio"), [locale]);
  const loginUrl = useMemo(() => `${localizePath(locale, "/login")}?returnUrl=${encodeURIComponent(returnUrl)}`, [locale, returnUrl]);

  useEffect(() => {
    if (auth.loading) {
      return;
    }

    if (!auth.user || !auth.token) {
      return;
    }

    let cancelled = false;

    void createCmsSsoBridge(auth.token, locale)
      .then((payload) => {
        if (cancelled) {
          return;
        }
        window.location.assign(payload.studio_url);
      })
      .catch(() => {
        if (cancelled) {
          return;
        }
        setError("SSO bridge 调用失败，请稍后重试。");
      });

    return () => {
      cancelled = true;
    };
  }, [auth.loading, auth.token, auth.user, locale]);

  if (auth.loading) {
    return <p className="text-sm text-[color:var(--v0-text-2)]">正在检查登录状态...</p>;
  }

  if (!auth.user || !auth.token) {
    return (
      <div className="grid gap-3">
        <p className="text-sm text-[color:var(--v0-text-2)]">进入 CMS Studio 需要先登录业务账号。</p>
        <Link href={loginUrl} className="v0-btn v0-btn-primary w-fit">
          前往登录
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      <p className="text-sm text-[color:var(--v0-text-2)]">
        {error ? "CMS 会话初始化失败。" : "正在准备 CMS 会话并跳转 Studio..."}
      </p>
      {error ? (
        <>
          <p className="text-sm text-rose-300">{error}</p>
          <a href={`${payloadBaseUrl.replace(/\/+$/, "")}/admin`} className="text-sm font-semibold text-[color:var(--v0-accent)] underline-offset-4 hover:underline">
            无桥接方式进入 `/admin`
          </a>
        </>
      ) : null}
    </div>
  );
}
