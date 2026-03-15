import { expect, test } from "@playwright/test";

import { capturePageState } from "./helpers/screenshot";

interface PageConfig {
  path: string;
  name: string;
  requiredElements: string[];
}

const PAGES_TO_VERIFY: PageConfig[] = [
  { path: "/", name: "homepage", requiredElements: ["h1", "nav"] },
  { path: "/tools", name: "tools-list", requiredElements: ["[data-testid='tool-card']"] },
  { path: "/tools/text-generator", name: "tool-detail", requiredElements: ["[data-testid='tool-output']"] },
];

for (const pageConfig of PAGES_TO_VERIFY) {
  test(`验证页面: ${pageConfig.name}`, async ({ page }) => {
    await page.goto(pageConfig.path);
    const state = await capturePageState(page, pageConfig.name);

    expect(
      state.consoleErrors,
      `[Codex 指令]: 页面 ${pageConfig.name} 存在控制台错误，请检查: ${state.consoleErrors.join("; ")}`,
    ).toHaveLength(0);

    for (const selector of pageConfig.requiredElements) {
      await expect(
        page.locator(selector).first(),
        `[Codex 指令]: 页面 ${pageConfig.name} 缺少关键元素 '${selector}'。请检查对应组件是否正确渲染。`,
      ).toBeVisible();
    }

    expect(state.title, `[Codex 指令]: 页面 ${pageConfig.name} 的 <title> 为空，请检查 SEO 配置。`).toBeTruthy();
  });
}
