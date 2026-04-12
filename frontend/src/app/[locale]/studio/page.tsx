import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";

import { StudioBridgeLauncher } from "@/components/cms/studio-bridge-launcher";
import { env } from "@/config/env";
import { routing } from "@/i18n/routing";
import { localizePath } from "@/lib/i18n";

interface StudioPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: StudioPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  return {
    title: "CMS Studio",
    description: "Payload CMS Studio",
    robots: {
      index: false,
      follow: false,
    },
    alternates: {
      canonical: localizePath(locale, "/studio"),
    },
  };
}

/**
 * CMS Studio 访问策略：
 * 1. 后台统一使用独立管理员账号登录；
 * 2. 前台用户账号不参与 CMS 鉴权，避免权限体系耦合。
 */
export default async function LocalizedStudioPage({ params }: StudioPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  if (!env.payloadBaseUrl.trim()) {
    return (
      <main className="mx-auto flex min-h-[65vh] w-full max-w-3xl items-center px-6 py-16">
        <section className="rounded-[20px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] p-6">
          <h1 className="text-2xl font-semibold text-[color:var(--v0-text)]">CMS Studio 未配置</h1>
          <p className="mt-3 text-sm leading-7 text-[color:var(--v0-text-2)]">
            请先设置环境变量 <code>PAYLOAD_BASE_URL</code>，然后刷新当前页面。
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-[65vh] w-full max-w-3xl items-center px-6 py-16">
      <section className="w-full rounded-[20px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] p-6">
        <h1 className="text-2xl font-semibold text-[color:var(--v0-text)]">CMS Studio</h1>
        <p className="mt-3 text-sm leading-7 text-[color:var(--v0-text-2)]">
          当前入口采用官方 Payload Admin 独立管理员账号模式，登录后可直接进入后台内容管理。
        </p>
        <div className="mt-4">
          <StudioBridgeLauncher locale={locale} payloadBaseUrl={env.payloadBaseUrl} />
        </div>
      </section>
    </main>
  );
}
