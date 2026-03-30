import { describe, expect, it } from "vitest";

import { getLocaleMessages } from "@/config/marketing";
import { buildMetadata } from "@/lib/seo";

describe("buildMetadata", () => {
  it("generates alternates for all enabled locales", () => {
    const metadata = buildMetadata("en", getLocaleMessages("en").home.seo);

    expect(metadata.alternates?.canonical).toContain("/");
    expect(metadata.alternates?.languages?.["en-US"]).toContain("/");
    expect(metadata.alternates?.languages?.["zh-CN"]).toContain("/zh-cn");
    expect(metadata.alternates?.languages?.["fr-FR"]).toContain("/fr");
    expect(metadata.alternates?.languages?.["es-ES"]).toContain("/es");
    expect(metadata.alternates?.languages?.["x-default"]).toContain("/");
  });
});
