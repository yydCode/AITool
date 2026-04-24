"use client";

import "@ant-design/v5-patch-for-react-19";
import { App } from "antd";

import { BackofficeLoginForm } from "@/components/backoffice/backoffice-login-form";
import { AdminAuthProvider } from "@/hooks/use-admin-auth";
import type { Locale } from "@/types/marketing";

interface BackofficeLoginPageViewProps {
  locale: Locale;
}

export function BackofficeLoginPageView({ locale }: BackofficeLoginPageViewProps) {
  return (
    <AdminAuthProvider locale={locale}>
      <App>
        <BackofficeLoginForm locale={locale} />
      </App>
    </AdminAuthProvider>
  );
}
