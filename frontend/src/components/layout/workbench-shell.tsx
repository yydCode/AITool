import type { ReactNode } from "react";

import type { Locale } from "@/types/marketing";

import { WorkbenchFooter } from "./site-footer";
import { WorkbenchHeader } from "./site-header";

export function WorkbenchShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <div className="min-h-screen text-[color:var(--v0-text)]">
      <WorkbenchHeader locale={locale} />
      <main>{children}</main>
      <WorkbenchFooter locale={locale} />
    </div>
  );
}
