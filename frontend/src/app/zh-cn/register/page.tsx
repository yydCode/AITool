import type { Metadata } from "next";

import { AuthPageView } from "@/components/marketing/page-views";
import { getLocaleMessages } from "@/config/marketing";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return {
    ...buildMetadata("zh-CN", getLocaleMessages("zh-CN").auth.register.seo),
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function ChineseRegisterPage() {
  return <AuthPageView locale="zh-CN" mode="register" />;
}
