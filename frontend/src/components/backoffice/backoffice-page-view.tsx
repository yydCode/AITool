"use client";

import Link from "next/link";

import { WorkspaceAuthGuard } from "@/components/auth/workspace-auth-guard";
import { localizePath } from "@/lib/i18n";
import type { Locale } from "@/types/marketing";

interface BackofficePageViewProps {
  locale: Locale;
}

/**
 * 统一后台聚合入口（Hub）。
 *
 * V1 范围：
 * 1. 内容管理：跳转 CMS Studio；
 * 2. 运营配置：查看 opsConfig 驱动项；
 * 3. 计费看板：查看只读漏斗与订阅指标。
 */
export function BackofficePageView({ locale }: BackofficePageViewProps) {
  const cards = [
    {
      title: "内容管理",
      description: "进入 CMS Studio，发布首页/工具页/博客内容。",
      href: localizePath(locale, "/studio"),
      cta: "打开 Studio",
    },
    {
      title: "运营配置",
      description: "维护公告栏、活动位、关键词集、重定向与实验开关。",
      href: localizePath(locale, "/studio"),
      cta: "编辑 Ops Config",
    },
    {
      title: "计费只读看板",
      description: "查看漏斗指标与订阅状态，验证增长链路是否稳定。",
      href: `${localizePath(locale, "/workspace")}?panel=billing`,
      cta: "查看看板",
    },
  ];

  return (
    <WorkspaceAuthGuard locale={locale}>
      <main className="mx-auto min-h-[70vh] w-full max-w-5xl px-6 py-12">
        <header className="mb-8">
          <p className="text-xs uppercase tracking-[0.18em] text-[color:var(--v0-text-3)]">Backoffice Hub</p>
          <h1 className="mt-3 text-3xl font-semibold text-[color:var(--v0-text)]">统一后台入口</h1>
          <p className="mt-3 text-sm leading-7 text-[color:var(--v0-text-2)]">
            当前阶段提供内容、运营与计费只读能力的聚合入口。所有高风险配置均应通过审计日志追踪。
          </p>
        </header>

        <section className="grid gap-4 md:grid-cols-3">
          {cards.map((card) => (
            <article key={card.title} className="rounded-2xl border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] p-5">
              <h2 className="text-base font-semibold text-[color:var(--v0-text)]">{card.title}</h2>
              <p className="mt-2 text-sm leading-6 text-[color:var(--v0-text-2)]">{card.description}</p>
              <Link href={card.href} className="mt-4 inline-flex text-sm font-semibold text-[color:var(--v0-accent)] underline-offset-4 hover:underline">
                {card.cta}
              </Link>
            </article>
          ))}
        </section>
      </main>
    </WorkspaceAuthGuard>
  );
}
