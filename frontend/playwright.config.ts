/**
 * Playwright 默认应指向前端站点，而不是 Payload CMS。
 *
 * 说明：
 * 1. `3010` 是本项目前端默认端口；
 * 2. CI 或本地自定义端口时，仍然优先使用 `PLAYWRIGHT_BASE_URL` 覆盖。
 */
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3010";

const config = {
    testDir: './e2e',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: process.env.CI ? 1 : undefined,
    reporter: 'html',
    use: {
      baseURL,
      trace: 'on-first-retry',
      screenshot: 'only-on-failure',
    },
    // 将在这里取消 webServer 配置，交由外部命令（如 make 或 docker）启动前端服务
    // 因为 Playwright webServer 配置容易受到 CLI 输出内容更改的影响而超时
  };

export default config;
