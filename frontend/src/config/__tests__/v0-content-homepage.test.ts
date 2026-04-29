import { describe, expect, it } from "vitest";

import { getV0SiteCopy } from "@/config/v0-content";

describe("v0 homepage copy", () => {
  it("keeps zh-CN homepage copy aligned with the workspace-first spec", () => {
    const copy = getV0SiteCopy("zh-CN");
    const productColumn = copy.footer.columns.find((column) => column.title === "产品");
    const resourcesColumn = copy.footer.columns.find((column) => column.title === "资源");
    const workspaceLink = productColumn?.links.find((link) => link.label === "工作台");
    const quickStartLink = resourcesColumn?.links.find((link) => link.label === "快速开始");

    expect(copy.home.title).not.toContain("V0 风格");
    expect(copy.home.description).toContain("工作台");
    expect(copy.home.bentoTitle).not.toContain("5 个图片工具");
    expect(copy.home.primaryCta.href).toBe("/workspace");
    expect(workspaceLink?.href).toBe("/workspace");
    expect(quickStartLink?.href).toBe("/workspace");
  });
});
