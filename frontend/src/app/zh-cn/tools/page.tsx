import type { Metadata } from "next";

import { ToolsDirectoryPageView } from "@/components/marketing/page-views";
import { getLocaleMessages } from "@/config/marketing";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("zh-CN", getLocaleMessages("zh-CN").workspaceHome.seo);
}

export default function ToolsPage() {
  return <ToolsDirectoryPageView locale="zh-CN" />;
}
