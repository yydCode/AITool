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
  const content = getToolMarketingEntry("zh-CN", slug);

  if (!content) {
    return {};
  }

  return buildMetadata("zh-CN", content.seo);
}

export default async function ChineseToolDetailPage({ params }: ToolDetailPageProps) {
  const { slug } = await params;

  if (!getToolMarketingEntry("zh-CN", slug)) {
    notFound();
  }

  return <ToolLandingPageView locale="zh-CN" slug={slug} />;
}
