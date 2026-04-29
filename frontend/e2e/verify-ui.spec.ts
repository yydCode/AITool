import { expect, test, type Page } from "@playwright/test";

import { capturePageState } from "./helpers/screenshot";

interface PageConfig {
  path: string;
  name: string;
  requiredElements: string[];
}

const CAPABILITY_BY_TOOL_SLUG: Record<string, string> = {
  "background-remover": "edit",
  "image-upscaler": "generate",
  "magic-eraser": "repair",
  "change-background": "edit",
  "watermark-remover": "repair",
};

/**
 * 旧 `/tools/*` 详情页会先触发 Next.js redirect，再由工作台客户端把 `tool`
 * 查询参数归一到 `capability`。Chromium 在这种两段跳转下偶发 `net::ERR_ABORTED`，
 * 这里统一兜底，避免把合法重定向误判成页面失败。
 */
async function gotoStable(page: Page, path: string) {
  try {
    await page.goto(path, { waitUntil: "domcontentloaded" });
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes("net::ERR_ABORTED")) {
      throw error;
    }
  }
  await page.waitForLoadState("domcontentloaded");
}

async function expectActiveMode(page: Page, modeId: string) {
  await expect(page.locator(`[data-testid='workspace-tool-nav'] button[data-mode-id='${modeId}'][data-active='true']`)).toBeVisible();
}

async function expectWorkspaceCapability(page: Page, capability: string) {
  await expect.poll(() => {
    const currentUrl = new URL(page.url());
    return `${currentUrl.pathname}?capability=${currentUrl.searchParams.get("capability") ?? ""}`;
  }).toMatch(new RegExp(`/workspace\\?capability=${capability}$`));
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
    requiredElements: ["[data-testid='workspace-app-bar']", "[data-testid='workspace-tool-nav']", "[data-testid='workspace-params-panel']"],
  },
  {
    path: "/zh-cn/tools/background-remover",
    name: "tool-entry-redirect-zh",
    requiredElements: ["[data-testid='workspace-app-bar']", "[data-testid='workspace-tool-nav']", "[data-testid='workspace-params-panel']"],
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
    await gotoStable(page, pageConfig.path);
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
  await gotoStable(page, "/workspace?capability=repair");
  await expectActiveMode(page, "repair");
  await expectWorkspaceCapability(page, "repair");
});

test("统一工作台兼容 legacy tool query 并归一到 capability", async ({ page }) => {
  await gotoStable(page, "/workspace?tool=magic-eraser");
  await expectActiveMode(page, "repair");
  await expectWorkspaceCapability(page, "repair");
});

test("统一工作台遇到非法工具参数时回退默认工具", async ({ page }) => {
  await gotoStable(page, "/workspace?tool=not-exist-tool");
  await expectActiveMode(page, "edit");
  await expectWorkspaceCapability(page, "edit");
});

test("工具详情路由会直接导流到统一工作台并自动选中工具", async ({ page }) => {
  await gotoStable(page, "/tools/image-upscaler");
  await expectActiveMode(page, "generate");
  await expectWorkspaceCapability(page, "generate");
});

test("去水印工具详情路由会导流到统一工作台并自动选中工具", async ({ page }) => {
  await gotoStable(page, "/tools/watermark-remover");
  await expectActiveMode(page, "repair");
  await expectWorkspaceCapability(page, "repair");
});

test("移动端可切换工具", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await gotoStable(page, "/workspace?tool=background-remover");
  await page.locator("[data-testid='workspace-tool-nav'] button[data-mode-id='repair']").click();
  await expectActiveMode(page, "repair");
  await expectWorkspaceCapability(page, "repair");
});

test("左侧工具栏切换后 URL 同步", async ({ page }) => {
  await gotoStable(page, "/workspace?capability=generate");
  await page.locator("[data-testid='workspace-tool-nav'] button[data-mode-id='edit']").click();
  await expectActiveMode(page, "edit");
  await expectWorkspaceCapability(page, "edit");
});

test("工具 query 参数与 mode 映射保持一致", async ({ page }) => {
  for (const [toolSlug, capability] of Object.entries(CAPABILITY_BY_TOOL_SLUG)) {
    await gotoStable(page, `/workspace?tool=${toolSlug}`);
    await expectActiveMode(page, capability);
    await expectWorkspaceCapability(page, capability);
  }
});

test("中文首页所有工作台入口都收敛到统一 workspace 路由", async ({ page }) => {
  await page.goto("/zh-cn");

  await expect(page.getByRole("link", { name: "打开工作台" }).first()).toHaveAttribute("href", "/zh-cn/workspace");
  await expect(page.locator("footer").getByRole("link", { name: "工作台" })).toHaveAttribute("href", "/zh-cn/workspace");

  await page.addInitScript(() => {
    window.localStorage.setItem("tool_website_token", "e2e-token");
    window.localStorage.setItem("tool_website_refresh_token", "e2e-refresh-token");
    window.localStorage.setItem(
      "tool_website_user",
      JSON.stringify({
        id: "e2e-user",
        email: "e2e@example.com",
        name: "E2E User",
        credits: 12,
        plan: "pro",
        cms_role: "member",
        backoffice_enabled: false,
        created_at: "2026-04-27T00:00:00.000Z",
      }),
    );
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/zh-cn");
  const header = page.locator("header").first();
  await header.locator('button[aria-label="主导航"], summary[aria-label="主导航"]').first().click();
  const mobileMenu = header.locator("details > div").first();
  await expect(mobileMenu.locator('a[href="/zh-cn/workspace"]').first()).toBeVisible();
});

test("文本工具公开页返回 404", async ({ page }) => {
  const response = await page.goto("/tools/text-generator", { waitUntil: "domcontentloaded" });
  expect(response?.status()).toBe(404);
});
