import type { ReactNode } from "react";

import type { Locale } from "@/types/marketing";

import { LandingFooter } from "./site-footer";
import { LandingHeader } from "./site-header";

export function LandingShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <div className="min-h-screen text-white">
      <LandingHeader locale={locale} />
      <main>{children}</main>
      <LandingFooter locale={locale} />
    </div>
  );
}
