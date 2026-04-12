import Link from "next/link";

import { localizePath } from "@/lib/i18n";
import type { Locale } from "@/types/marketing";

interface StudioBridgeLauncherProps {
  locale: Locale;
  payloadBaseUrl: string;
}

/**
 * 后台入口引导组件（管理员账号模式）。
 *
 * 设计原则：
 * 1. 后台账号与前台用户体系彻底分离；
 * 2. 统一引导到 Payload `/admin/login` 登录；
 * 3. 已登录场景可直接进入 `/admin`。
 */
export function StudioBridgeLauncher({ locale, payloadBaseUrl }: StudioBridgeLauncherProps) {
  const normalizedBase = payloadBaseUrl.replace(/\/+$/, "");
  const adminLoginUrl = `${normalizedBase}/admin/login`;
  const adminHomeUrl = `${normalizedBase}/admin`;
  const backofficeUrl = localizePath(locale, "/backoffice");

  return (
    <div className="grid gap-3">
      <p className="text-sm text-[color:var(--v0-text-2)]">后台管理使用独立管理员账号登录，不复用前台用户账号。</p>
      <div className="flex flex-wrap items-center gap-3">
        <a href={adminLoginUrl} className="v0-btn v0-btn-primary">
          前往管理员登录
        </a>
        <a href={adminHomeUrl} className="v0-btn v0-btn-ghost">
          已登录直接进入后台
        </a>
        <Link href={backofficeUrl} className="text-sm font-semibold text-[color:var(--v0-accent)] underline-offset-4 hover:underline">
          返回 Backoffice Hub
        </Link>
      </div>
      <p className="text-xs text-[color:var(--v0-text-3)]">
        若首次部署，请先配置 <code>PAYLOAD_ADMIN_EMAIL</code> 与 <code>PAYLOAD_ADMIN_PASSWORD</code>。
      </p>
    </div>
  );
}

