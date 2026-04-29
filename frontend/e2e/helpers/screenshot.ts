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

  // 工作台页现在会维持 SSE/轮询相关活动，不能再把 `networkidle`
  // 当成唯一稳定信号，否则会把合法的常驻连接误判成页面卡死。
  await page.waitForLoadState("domcontentloaded");
  try {
    await page.waitForLoadState("networkidle", { timeout: 2_000 });
  } catch {
    await page.waitForTimeout(300);
  }
  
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
