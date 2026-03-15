"use client";

import { ReactNode } from "react";

import { useAuth } from "@/hooks/use-auth";

import { SiteHeader } from "./site-header";

export function AppShell({ children }: { children: ReactNode }) {
  const { loading } = useAuth();

  if (loading) {
    return <div className="p-8 text-sm text-[var(--ink-tertiary)]">加载中...</div>;
  }

  return (
    <div className="min-h-screen bg-[var(--page-shell)] text-[var(--ink-primary)]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1240px] px-4 pb-16 pt-8 md:px-8 md:pt-10">{children}</main>
    </div>
  );
}
