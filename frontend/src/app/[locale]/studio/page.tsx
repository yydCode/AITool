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
 * 1. 默认通过业务后端 SSO bridge 跳转到 CMS `/admin`；
 * 2. 若 bridge 不可用，页面会展示回退入口，便于联调排障。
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

  const studioUrl = `${env.payloadBaseUrl.replace(/\/+$/, "")}/admin`;
  return (
    <main className="mx-auto flex min-h-[65vh] w-full max-w-3xl items-center px-6 py-16">
      <section className="w-full rounded-[20px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] p-6">
        <h1 className="text-2xl font-semibold text-[color:var(--v0-text)]">CMS Studio</h1>
        <p className="mt-3 text-sm leading-7 text-[color:var(--v0-text-2)]">
          当前入口会先通过业务登录态换取 CMS 会话，再跳转到管理后台。
        </p>
        <div className="mt-4">
          <StudioBridgeLauncher locale={locale} payloadBaseUrl={studioUrl.replace(/\/admin$/, "")} />
        </div>
      </section>
    </main>
  );
}
