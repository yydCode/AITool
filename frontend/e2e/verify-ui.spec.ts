import { expect, test } from "@playwright/test";

import { capturePageState } from "./helpers/screenshot";

interface PageConfig {
  path: string;
  name: string;
  requiredElements: string[];
}

const PAGES_TO_VERIFY: PageConfig[] = [
  { path: "/", name: "homepage-en", requiredElements: ["h1", "nav", "footer", "#image-tools"] },
  { path: "/zh-cn", name: "homepage-zh", requiredElements: ["h1", "nav", "footer", "#image-tools"] },
  { path: "/pricing", name: "pricing-en", requiredElements: ["h1", "nav", "footer"] },
  { path: "/zh-cn/pricing", name: "pricing-zh", requiredElements: ["h1", "nav", "footer"] },
  { path: "/tools", name: "workspace-en", requiredElements: ["h1", "nav", "footer", "[data-testid='tool-card']"] },
  { path: "/zh-cn/tools", name: "workspace-zh", requiredElements: ["h1", "nav", "footer", "[data-testid='tool-card']"] },
  { path: "/tools/background-remover", name: "tool-detail-en", requiredElements: ["h1", "nav", "footer", "#workspace", "[data-testid='tool-output']"] },
  { path: "/zh-cn/tools/background-remover", name: "tool-detail-zh", requiredElements: ["h1", "nav", "footer", "#workspace", "[data-testid='tool-output']"] },
  { path: "/login", name: "login-en", requiredElements: ["form", "h1", "nav", "footer"] },
  { path: "/zh-cn/login", name: "login-zh", requiredElements: ["form", "h1", "nav", "footer"] },
  { path: "/register", name: "register-en", requiredElements: ["form", "h1", "nav", "footer"] },
  { path: "/zh-cn/register", name: "register-zh", requiredElements: ["form", "h1", "nav", "footer"] },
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

test("文本工具公开页返回 404", async ({ page }) => {
  const response = await page.goto("/tools/text-generator");
  expect(response?.status()).toBe(404);
});
