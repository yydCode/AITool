import { getLocaleMessages } from "@/config/marketing";
import type { Locale, LocalizedToolCard } from "@/types/marketing";

import { ToolCard } from "./tool-card";

interface ToolListProps {
  locale: Locale;
  tools: LocalizedToolCard[];
  emptyState: string;
}

export function ToolList({ locale, tools, emptyState }: ToolListProps) {
  const messages = getLocaleMessages(locale);

  if (tools.length === 0) {
    return (
      <section className="rounded-[30px] border border-white/10 bg-white/4 p-8 text-base leading-8 text-white/58 shadow-[0_26px_90px_-58px_rgba(0,0,0,0.52)] backdrop-blur-xl">
        {emptyState}
      </section>
    );
  }

  return (
    <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {tools.map((tool) => (
        <ToolCard
          key={tool.slug}
          locale={locale}
          tool={tool}
          activeLabel={messages.common.activeLabel}
          inactiveLabel={messages.common.inactiveLabel}
        />
      ))}
    </section>
  );
}
