import { test, expect, type Page } from '@playwright/test'

/**
 * P5 试点链路 E2E：登录 → 用户管理 CRUD → 查询 → 权限页 → 登出。
 * 把 P5 质量报告第二节的浏览器演练固化为可重跑用例。
 * mock 登录不校验密码，用 admin/123456 走真实表单交互。
 */

const LOGIN_URL = /\/login$/

async function clearAuth(page: Page): Promise<void> {
  await page.goto('/')
  await page.evaluate(() => {
    localStorage.clear()
    // token 存在 cookie，用户信息存在 localStorage，两处都要清
    document.cookie.split(';').forEach(c => {
      const name = c.split('=')[0]?.trim()
      if (name) document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`
    })
  })
  await page.reload()
}

async function login(page: Page): Promise<void> {
  await clearAuth(page)
  const inputs = page.locator('.login-form input')
  await expect(inputs.first()).toBeVisible()
  await inputs.nth(0).fill('admin')
  await inputs.nth(1).fill('123456')
  await page.locator('.login-submit, button[type="submit"], .login-btn').first().click()
  await expect(page).not.toHaveURL(LOGIN_URL, { timeout: 10_000 })
}

test.describe('试点全链路', () => {
  test.beforeEach(async ({ page }) => {
    await login(page)
  })

  test('登录态写入本地存储', async ({ page }) => {
    await expect(page).toHaveURL(/\/welcome$/)
    // token 写 cookie，完整用户信息写 localStorage
    const info = await page.evaluate(() => ({
      token: document.cookie.includes('z-admin-token'),
      user: localStorage.getItem('z-admin-user-info'),
    }))
    expect(info.token).toBe(true)
    expect(info.user).toBeTruthy()
  })

  test('用户管理列表渲染并可新增', async ({ page }) => {
    await page.goto('/system/user')
    const rows = page.locator('.ivu-table-tbody tr')
    await expect(rows.first()).toBeVisible()
    expect(await rows.count()).toBeGreaterThan(0)

    await page
      .getByRole('button', { name: /新增用户/ })
      .first()
      .click()
    const inputs = page.locator('.ivu-modal-body input')
    await expect(inputs.first()).toBeVisible()
    await inputs.nth(0).fill(`e2e_${Date.now()}`)
    await inputs.nth(1).fill('E2E 演练用户')
    await page.locator('.ivu-modal-footer button.ivu-btn-primary').first().click()
    await expect(page.getByText('新增成功')).toBeVisible({ timeout: 8_000 })
  })

  test('用户列表按关键字查询', async ({ page }) => {
    await page.goto('/system/user')
    const search = page.getByPlaceholder('请输入关键字')
    await search.fill('admin')
    await page.getByRole('button', { name: '查询' }).click()
    await expect(page.locator('.ivu-table-tbody tr').first()).toBeVisible()
  })

  test('权限演示页可达', async ({ page }) => {
    await page.goto('/permission')
    await expect(page.getByRole('heading', { name: /权限演示/ })).toBeVisible()
  })

  test('退出系统清空登录态', async ({ page }) => {
    await page.locator('.user-menu__trigger').first().click()
    await page.getByText('退出系统', { exact: true }).first().click()
    await expect(page).toHaveURL(LOGIN_URL, { timeout: 8_000 })
    const storage = await page.evaluate(() => ({
      token: document.cookie.includes('z-admin-token'),
      user: localStorage.getItem('z-admin-user-info'),
    }))
    expect(storage.token).toBe(false)
    expect(storage.user).toBeNull()
  })
})
