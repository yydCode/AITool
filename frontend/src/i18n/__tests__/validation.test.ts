import { describe, expect, it } from "vitest";

import { getLocaleMessages, locales } from "@/config/marketing";
import { getV0SiteCopy } from "@/config/v0-content";
import { localeMessageTemplates } from "@/i18n/message-templates";
import { enabledLocales } from "@/i18n/locales";

function describeShape(value: unknown): unknown {
  if (Array.isArray(value)) {
    return {
      type: "array",
      item: value.length > 0 ? describeShape(value[0]) : "empty-array",
    };
  }

  if (typeof value === "function") {
    return `function:${value.length}`;
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, nestedValue]) => [key, describeShape(nestedValue)]),
    );
  }

  return typeof value;
}

function extractTemplateKeys(template: string): string[] {
  return Array.from(template.matchAll(/\{(\w+)\}/g), (match) => match[1] ?? "").sort();
}

describe("i18n validation", () => {
  it("keeps the enabled locale registry aligned with the exported locale list", () => {
    expect(locales).toEqual(enabledLocales);
  });

  it("keeps locale message shapes aligned across enabled locales", () => {
    const [baselineLocale, ...otherLocales] = locales;
    const baselineShape = describeShape(getLocaleMessages(baselineLocale));

    for (const locale of otherLocales) {
      expect(describeShape(getLocaleMessages(locale))).toEqual(baselineShape);
    }
  });

  it("keeps V0 site copy shapes aligned across enabled locales", () => {
    const [baselineLocale, ...otherLocales] = locales;
    const baselineShape = describeShape(getV0SiteCopy(baselineLocale));

    for (const locale of otherLocales) {
      expect(describeShape(getV0SiteCopy(locale))).toEqual(baselineShape);
    }
  });

  it("ensures required SEO fields exist for every enabled locale", () => {
    for (const locale of locales) {
      const messages = getLocaleMessages(locale);
      const seoEntries = [
        messages.home.seo,
        messages.pricing.seo,
        messages.workspaceHome.seo,
        messages.auth.login.seo,
        messages.auth.register.seo,
        ...Object.values(messages.tools).map((tool) => tool.seo),
      ];

      for (const entry of seoEntries) {
        expect(entry.title).toBeTruthy();
        expect(entry.description).toBeTruthy();
        expect(entry.path).toBeTruthy();
        expect(entry.image).toBeTruthy();
        expect(entry.keywords.length).toBeGreaterThan(0);
      }
    }
  });

  it("keeps named placeholders aligned across locales", () => {
    const [baselineLocale, ...otherLocales] = locales;
    const baselineTemplates = localeMessageTemplates[baselineLocale];

    for (const locale of otherLocales) {
      const targetTemplates = localeMessageTemplates[locale];

      for (const templateKey of Object.keys(baselineTemplates) as Array<keyof typeof baselineTemplates>) {
        expect(extractTemplateKeys(targetTemplates[templateKey])).toEqual(
          extractTemplateKeys(baselineTemplates[templateKey]),
        );
      }
    }
  });
});
