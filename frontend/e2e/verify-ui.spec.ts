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
  { path: "/tools", name: "tools-directory-en", requiredElements: ["h1", "nav", "footer", "[data-testid='tool-card']"] },
  { path: "/zh-cn/tools", name: "tools-directory-zh", requiredElements: ["h1", "nav", "footer", "[data-testid='tool-card']"] },
  {
    path: "/workspace",
    name: "workspace-app-en",
    requiredElements: [
      "h1",
      "nav",
      "[data-testid='workspace-app-bar']",
      "[data-testid='workspace-left-rail']",
      "[data-testid='workspace-tool-nav']",
      "[data-testid='unified-workspace-main']",
      "[data-testid='workspace-params-panel']",
    ],
  },
  {
    path: "/zh-cn/workspace",
    name: "workspace-app-zh",
    requiredElements: [
      "h1",
      "nav",
      "[data-testid='workspace-app-bar']",
      "[data-testid='workspace-left-rail']",
      "[data-testid='workspace-tool-nav']",
      "[data-testid='unified-workspace-main']",
      "[data-testid='workspace-params-panel']",
    ],
  },
  {
    path: "/tools/background-remover",
    name: "tool-entry-redirect-en",
    requiredElements: ["h1", "nav", "[data-testid='workspace-tool-nav']", "[data-testid='workspace-params-panel']"],
  },
  {
    path: "/zh-cn/tools/background-remover",
    name: "tool-entry-redirect-zh",
    requiredElements: ["h1", "nav", "[data-testid='workspace-tool-nav']", "[data-testid='workspace-params-panel']"],
  },
  { path: "/login", name: "login-en", requiredElements: ["form", "h1", "nav", "footer"] },
  { path: "/zh-cn/login", name: "login-zh", requiredElements: ["form", "h1", "nav", "footer"] },
  { path: "/register", name: "register-en", requiredElements: ["form", "h1", "nav", "footer"] },
  { path: "/zh-cn/register", name: "register-zh", requiredElements: ["form", "h1", "nav", "footer"] },
  {
    path: "/backoffice/login",
    name: "backoffice-login-en",
    requiredElements: [
      "[data-testid='backoffice-login-email']",
      "[data-testid='backoffice-login-password']",
      "[data-testid='backoffice-login-submit']",
    ],
  },
  {
    path: "/zh-cn/backoffice/login",
    name: "backoffice-login-zh",
    requiredElements: [
      "[data-testid='backoffice-login-email']",
      "[data-testid='backoffice-login-password']",
      "[data-testid='backoffice-login-submit']",
    ],
  },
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

test("统一工作台支持通过 query 参数默认选中工具", async ({ page }) => {
  await page.goto("/workspace?tool=magic-eraser");
  await expect(page.locator("[data-testid='workspace-tool-nav'] button[data-tool-slug='magic-eraser'][data-active='true']")).toBeVisible();
});

test("统一工作台遇到非法工具参数时回退默认工具", async ({ page }) => {
  await page.goto("/workspace?tool=not-exist-tool");
  await expect(page.locator("[data-testid='workspace-tool-nav'] button[data-tool-slug='home'][data-active='true']")).toBeVisible();
});

test("工具详情路由会直接导流到统一工作台并自动选中工具", async ({ page }) => {
  await page.goto("/tools/image-upscaler");
  await expect(page).toHaveURL(/\/workspace\?tool=image-upscaler/);
  await expect(page.locator("[data-testid='workspace-tool-nav'] button[data-tool-slug='image-upscaler'][data-active='true']")).toBeVisible();
});

test("移动端可切换工具", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/workspace?tool=background-remover");
  await page.locator("[data-testid='workspace-tool-nav'] button[data-tool-slug='magic-eraser']").click();
  await expect(page).toHaveURL(/\/workspace\?tool=magic-eraser/);
  await expect(page.locator("[data-testid='workspace-tool-nav'] button[data-tool-slug='magic-eraser'][data-active='true']")).toBeVisible();
});

test("左侧工具栏切换后 URL 同步", async ({ page }) => {
  await page.goto("/workspace?tool=background-remover");
  await page.locator("[data-testid='workspace-tool-nav'] button[data-tool-slug='change-background']").click();
  await expect(page).toHaveURL(/\/workspace\?tool=change-background/);
});

test("文本工具公开页返回 404", async ({ page }) => {
  const response = await page.goto("/tools/text-generator");
  expect(response?.status()).toBe(404);
});
