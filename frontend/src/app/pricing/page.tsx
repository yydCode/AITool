import type { Metadata } from "next";

import { PricingPageView } from "@/components/marketing/page-views";
import { getLocaleMessages } from "@/config/marketing";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("en", getLocaleMessages("en").pricing.seo);
}

export default function PricingPage() {
  return <PricingPageView locale="en" />;
}
