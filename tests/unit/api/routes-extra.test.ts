/**
 * api/routes 的 Mock 分支：测试环境 USE_MOCK=true 时直接返回本地路由表，
 * 与 nonMockBranch.test.ts 的真实请求分支互补，确保三元两侧都被覆盖。
 */
import { describe, expect, it } from 'vitest'
import { getAsyncRoutes } from '@/api/routes'

describe('api/routes（mock 分支）', () => {
  it('返回本地 mock 路由数组', async () => {
    const res = await getAsyncRoutes()
    expect(res.code).toBe(200)
    expect(Array.isArray(res.data)).toBe(true)
    expect(res.data.length).toBeGreaterThan(0)
  })
})
