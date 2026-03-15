import Link from "next/link";

import { ToolSummary } from "@/types/contracts";

export function ToolCard({ tool }: { tool: ToolSummary }) {
  return (
    <article
      data-testid="tool-card"
      className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition hover:shadow"
    >
      <h2 className="text-lg font-semibold text-zinc-900">{tool.name}</h2>
      <p className="mt-2 text-sm text-zinc-600">{tool.description}</p>
      <div className="mt-4 flex items-center justify-between text-xs text-zinc-500">
        <span>{tool.category}</span>
        <Link href={`/tools/${tool.slug}`} className="font-medium text-zinc-900">
          打开
        </Link>
      </div>
    </article>
  );
}
