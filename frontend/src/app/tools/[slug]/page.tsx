"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { ToolExecutionPanel } from "@/components/tools/tool-execution-panel";
import { fetchToolDetail } from "@/services/tools";
import { ToolDetail } from "@/types/contracts";

export default function ToolDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [tool, setTool] = useState<ToolDetail | null>(null);

  useEffect(() => {
    if (!slug) {
      return;
    }
    fetchToolDetail(slug).then((detail) => setTool(detail));
  }, [slug]);

  if (!tool) {
    return <p className="text-sm text-zinc-500">加载工具详情中...</p>;
  }

  return (
    <section className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold text-zinc-900">{tool.name}</h1>
        <p className="text-zinc-600">{tool.description}</p>
      </header>
      <ToolExecutionPanel tool={tool} />
    </section>
  );
}
