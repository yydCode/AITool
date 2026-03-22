import type { Metadata } from "next";

import { PricingPageView } from "@/components/marketing/page-views";
import { getLocaleMessages } from "@/config/marketing";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("zh-CN", getLocaleMessages("zh-CN").pricing.seo);
}

export default function PricingPage() {
  return <PricingPageView locale="zh-CN" />;
}
