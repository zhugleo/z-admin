import { defineConfig, devices } from '@playwright/test'

/**
 * E2E 配置：试点链路（登录 → 动态路由 → 用户管理 CRUD → 权限页 → 登出）。
 * - channel: 'chrome' 用系统 Chrome，CI runner（ubuntu-latest）已预装，无需下载浏览器。
 * - webServer 自动起 dev server，本地与 CI 行为一致；CI 上禁止复用已有服务。
 * - workers: 1 —— mock 数据在 server 进程内是单例，串行避免状态互相污染。
 */
const port = 5173
const baseURL = `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL,
    channel: 'chrome',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome'],
  },
  outputDir: './node_modules/.tmp/playwright-results',
  webServer: {
    command: `pnpm dev --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
})
