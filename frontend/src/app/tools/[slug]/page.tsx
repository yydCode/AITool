import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ToolLandingPageView } from "@/components/marketing/page-views";
import { getToolMarketingEntry } from "@/config/marketing";
import { buildMetadata } from "@/lib/seo";

interface ToolDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ToolDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const content = getToolMarketingEntry("en", slug);

  if (!content) {
    return {};
  }

  return buildMetadata("en", content.seo);
}

export default async function ToolDetailPage({ params }: ToolDetailPageProps) {
  const { slug } = await params;

  if (!getToolMarketingEntry("en", slug)) {
    notFound();
  }

  return <ToolLandingPageView locale="en" slug={slug} />;
}
