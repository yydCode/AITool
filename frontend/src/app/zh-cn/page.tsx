import type { Metadata } from "next";

import { HomePageView } from "@/components/marketing/page-views";
import { getLocaleMessages } from "@/config/marketing";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("zh-CN", getLocaleMessages("zh-CN").home.seo);
}

export default function HomePage() {
  return <HomePageView locale="zh-CN" />;
}
