"use client";

import { useEffect, useState } from "react";

import { ToolList } from "@/components/tools/tool-list";
import { fetchTools } from "@/services/tools";
import { ToolSummary } from "@/types/contracts";

export default function ToolsPage() {
  const [tools, setTools] = useState<ToolSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTools()
      .then((items) => setTools(items))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-zinc-900">工具中心</h1>
        <p className="mt-2 text-zinc-600">当前首批可用工具：text-generator。</p>
      </div>
      {loading ? <p className="text-sm text-zinc-500">加载工具中...</p> : <ToolList tools={tools} />}
    </section>
  );
}
