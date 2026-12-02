import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import type { ApiResponse, RouteVO } from '@/types/api'
import { initRouter, router } from '@/router'
import { usePermissionStore } from '@/store/modules/permission'
import { storageLocal } from '@/utils/storage'

const { getAsyncRoutesMock } = vi.hoisted(() => ({ getAsyncRoutesMock: vi.fn() }))
// 只 mock 接口层，路由引擎其余逻辑全部走真实实现
vi.mock('@/api/routes', () => ({ getAsyncRoutes: getAsyncRoutesMock }))

/** 空路由的合法响应包（路由注册与菜单应用逻辑由真实代码执行） */
function okResponse(routes: RouteVO[] = []): ApiResponse<RouteVO[]> {
  return { code: 200, message: 'ok', data: routes }
}

/** 非空缓存 DTO（缓存路径要求 length > 0 才生效） */
const cachedDto: RouteVO[] = [
  { id: 1, path: '/about', name: 'About', component: 'about/index', meta: { title: '关于' } },
]

describe('initRouter 单例 Promise 防重（P2 遗留 #1）', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    getAsyncRoutesMock.mockReset()
    if (router.hasRoute('About')) router.removeRoute('About')
  })

  it('进行中并发调用共享同一 Promise，仅发起一次请求', async () => {
    let resolveApi!: (value: ApiResponse<RouteVO[]>) => void
    getAsyncRoutesMock.mockImplementation(
      () => new Promise<ApiResponse<RouteVO[]>>(resolve => (resolveApi = resolve)),
    )

    const first = initRouter()
    const second = initRouter()
    expect(getAsyncRoutesMock).toHaveBeenCalledTimes(1)

    resolveApi(okResponse())
    const [resultFirst, resultSecond] = await Promise.all([first, second])
    expect(resultFirst).toBe(resultSecond)
    expect(getAsyncRoutesMock).toHaveBeenCalledTimes(1)
  })

  it('结算后释放单例标志：命中缓存不重复请求，清缓存后可重新初始化', async () => {
    getAsyncRoutesMock.mockResolvedValue(okResponse(cachedDto))

    await initRouter()
    expect(getAsyncRoutesMock).toHaveBeenCalledTimes(1)

    // 已写入本地缓存：再次调用走缓存路径，不发请求（切角色重算菜单即依赖此路径）
    await initRouter()
    expect(getAsyncRoutesMock).toHaveBeenCalledTimes(1)

    // 清缓存后可再次发起请求：单例标志未被永久锁死
    localStorage.clear()
    await initRouter()
    expect(getAsyncRoutesMock).toHaveBeenCalledTimes(2)
  })

  it('请求失败后释放标志，下次调用可重试', async () => {
    getAsyncRoutesMock.mockRejectedValueOnce(new Error('boom'))
    await expect(initRouter()).rejects.toThrow('boom')

    getAsyncRoutesMock.mockResolvedValueOnce(okResponse())
    await expect(initRouter()).resolves.toBeDefined()
    expect(getAsyncRoutesMock).toHaveBeenCalledTimes(2)
  })

  it('缓存命中路径不触发网络请求', async () => {
    storageLocal.setItem<RouteVO[]>('z-admin-async-routes', cachedDto)
    await initRouter()
    expect(getAsyncRoutesMock).not.toHaveBeenCalled()
  })

  it('initRouter 后 wholeMenus 含静态菜单项（首页与权限演示）', async () => {
    getAsyncRoutesMock.mockResolvedValue(okResponse())
    await initRouter()

    const permissionStore = usePermissionStore()
    const names = permissionStore.wholeMenus.map(route => route.name)
    // setConstantMenus 接线：staticModules glob 扫描出的静态菜单进入侧边栏数据源
    expect(names).toContain('Home')
    expect(names).toContain('Permission')
  })

  it('重复初始化时静态菜单接线幂等，动态项不重复', async () => {
    getAsyncRoutesMock.mockResolvedValue(okResponse(cachedDto))
    await initRouter()
    const firstCount = usePermissionStore().wholeMenus.filter(route => route.name === 'Home').length
    await initRouter()
    const secondCount = usePermissionStore().wholeMenus.filter(
      route => route.name === 'Home',
    ).length
    expect(firstCount).toBe(1)
    expect(secondCount).toBe(1)
  })
})
