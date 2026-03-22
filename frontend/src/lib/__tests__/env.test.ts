import { describe, expect, it } from "vitest";

import { env } from "@/config/env";

describe("frontend env config", () => {
  it("exposes a site url fallback", () => {
    expect(env.siteUrl).toBeTruthy();
  });

  it("resolves an internal api base url fallback", () => {
    expect(env.internalApiBaseUrl).toBeTypeOf("string");
  });
});
