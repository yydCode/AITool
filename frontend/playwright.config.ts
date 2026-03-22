const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3011";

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
