"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useState } from "react";

import type { V0SiteCopy } from "@/config/v0-content";
import { localizePath } from "@/lib/i18n";
import type { Locale } from "@/types/marketing";

const yearlyBillingCopy: Record<Locale, (annualPrice: number) => string> = {
  en: (annualPrice) => `Billed annually at $${annualPrice} / year`,
  "zh-CN": (annualPrice) => `按年计费 $${annualPrice} / 年`,
  fr: (annualPrice) => `Facturé annuellement à $${annualPrice} / an`,
  es: (annualPrice) => `Facturado anualmente a $${annualPrice} / año`,
};

const billingCycleAriaLabel: Record<Locale, string> = {
  en: "Billing cycle",
  "zh-CN": "计费周期",
  fr: "Cycle de facturation",
  es: "Ciclo de facturación",
};

function BorderBeam() {
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[30px] pointer-events-none">
      <div
        className="absolute h-24 w-24 bg-white/20 blur-xl border-beam"
        style={{
          offsetPath: "rect(0 100% 100% 0 round 30px)",
        }}
      />
    </div>
  );
}

export function PricingPlans({ locale, content }: { locale: Locale; content: V0SiteCopy["pricing"] }) {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");

  return (
    <div className="grid gap-10">
      <div className="flex flex-col items-center gap-6 text-center">
        <div className="inline-flex items-center rounded-full border border-zinc-800 bg-zinc-900 p-1" role="group" aria-label={billingCycleAriaLabel[locale]}>
          <button
            type="button"
            onClick={() => setBillingCycle("monthly")}
            className={`relative rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500 ${billingCycle === "monthly" ? "text-white" : "text-zinc-400"}`}
            aria-pressed={billingCycle === "monthly"}
          >
            {billingCycle === "monthly" ? (
              <motion.span layoutId="billing-toggle" className="absolute inset-0 rounded-full bg-zinc-800" transition={{ type: "spring", stiffness: 500, damping: 30 }} />
            ) : null}
            <span className="relative z-10">{content.monthlyLabel}</span>
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle("yearly")}
            className={`relative rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500 ${billingCycle === "yearly" ? "text-white" : "text-zinc-400"}`}
            aria-pressed={billingCycle === "yearly"}
          >
            {billingCycle === "yearly" ? (
              <motion.span layoutId="billing-toggle" className="absolute inset-0 rounded-full bg-zinc-800" transition={{ type: "spring", stiffness: 500, damping: 30 }} />
            ) : null}
            <span className="relative z-10">{content.yearlyLabel}</span>
            <span className="relative z-10 ml-2 rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs text-emerald-400">{content.savingsLabel}</span>
          </button>
        </div>

        <p className="max-w-3xl text-sm leading-7 text-zinc-400">{content.note}</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {content.plans.map((plan) => {
          const currentPrice = plan.price[billingCycle];
          const isFree = currentPrice === 0;

          return (
            <article
              key={plan.name}
              className={`relative rounded-[30px] border p-6 transition-all duration-300 hover:-translate-y-1 ${plan.highlighted ? "border-zinc-700 bg-zinc-900 v0-card-glow" : "border-zinc-800 bg-zinc-900/60 hover:border-zinc-700"}`}
            >
              {plan.highlighted ? <BorderBeam /> : null}
              {plan.badge ? (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-white px-3 py-1 text-xs font-medium text-zinc-950">
                  {plan.badge}
                </div>
              ) : null}

              <div className="space-y-4">
                <div>
                  <h3 className="text-xl font-semibold text-white">{plan.name}</h3>
                  <p className="mt-2 text-sm text-zinc-400">{plan.description}</p>
                </div>
                <div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-bold text-white">{isFree ? "$0" : `$${currentPrice}`}</span>
                    <span className="text-sm text-zinc-400">{plan.price.unit}</span>
                  </div>
                  {billingCycle === "yearly" && !isFree ? (
                    <p className="mt-1 text-xs text-zinc-500">
                      {yearlyBillingCopy[locale](currentPrice * 12)}
                    </p>
                  ) : null}
                </div>
              </div>

              <ul className="mt-8 space-y-3">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-3 text-sm text-zinc-300">
                    <Check className="h-4 w-4 shrink-0 text-emerald-500" strokeWidth={1.5} />
                    {feature}
                  </li>
                ))}
              </ul>

              <Link
                href={localizePath(locale, plan.cta.href)}
                className={`mt-8 w-full ${plan.highlighted ? "v0-btn v0-btn-primary v0-shimmer" : "v0-btn v0-btn-secondary"}`}
              >
                {plan.cta.label}
              </Link>
            </article>
          );
        })}
      </div>
    </div>
  );
}
