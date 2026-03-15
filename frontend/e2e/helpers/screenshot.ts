import { Page } from "@playwright/test";
import path from "path";

/**
 * 截图并采集控制台错误
 * [Codex 指令]: 修改 UI 后，调用此方法对关键页面截图。
 * 截图保存在 e2e/__screenshots__/，你可以查看截图确认 UI 是否正确。
 */
export async function capturePageState(page: Page, pageName: string) {
  const errors: string[] = [];
  
  // 监听控制台错误
  page.on("console", msg => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", err => errors.push(err.message));

  // 等待页面稳定
  await page.waitForLoadState("networkidle");
  
  // 截图
  const screenshotPath = path.join(__dirname, "../__screenshots__", `${pageName}.png`);
  await page.screenshot({ path: screenshotPath, fullPage: true });

  return {
    screenshotPath,
    consoleErrors: errors,
    title: await page.title(),
    url: page.url(),
  };
}
