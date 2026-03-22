import type { ReactNode } from "react";

import type { Locale } from "@/types/marketing";

import { LandingShell } from "./landing-shell";

export function MarketingShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LandingShell locale={locale}>{children}</LandingShell>;
}
