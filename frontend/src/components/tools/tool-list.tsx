import { ToolSummary } from "@/types/contracts";

import { ToolCard } from "./tool-card";

export function ToolList({ tools }: { tools: ToolSummary[] }) {
  return (
    <section className="grid gap-4 md:grid-cols-2">
      {tools.map((tool) => (
        <ToolCard key={tool.slug} tool={tool} />
      ))}
    </section>
  );
}
