import { describe, expect, it } from "vitest";

import sitemap from "@/app/sitemap";

describe("sitemap", () => {
  it("includes language alternates for public routes", async () => {
    const entries = await sitemap();
    const homeEntry = entries.find((entry) => entry.url.endsWith("/"));

    expect(homeEntry).toBeTruthy();
    expect(homeEntry?.alternates?.languages?.["en-US"]).toContain("/");
    expect(homeEntry?.alternates?.languages?.["zh-CN"]).toContain("/zh-cn");
    expect(homeEntry?.alternates?.languages?.["fr-FR"]).toContain("/fr");
    expect(homeEntry?.alternates?.languages?.["es-ES"]).toContain("/es");
  });
});
