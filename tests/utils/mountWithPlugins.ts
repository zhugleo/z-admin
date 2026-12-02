import { createTestingPinia } from '@pinia/testing'
import { mount, type VueWrapper } from '@vue/test-utils'
import type { Directive } from 'vue'
import { vi } from 'vitest'
import { defineComponent, type Component } from 'vue'
import { createMemoryHistory, createRouter, type RouteRecordRaw, type Router } from 'vue-router'
import type { Pinia } from 'pinia'
import * as ViewUIPlus from 'view-ui-plus'
import { authDirective, permsDirective } from '@/directives/auth'

export interface MountWithPluginsOptions {
  /** 预置各 store 的 state，按 store id 索引，用于注入 user/permission 等初始态 */
  initialState?: Record<string, Record<string, unknown>>
  /** 是否用 spy 替换 store actions（默认 true，隔离真实网络请求） */
  stubActions?: boolean
  /** 路由表，默认空表；使用 memory history，不触碰真实 URL */
  routes?: RouteRecordRaw[]
  /** 额外注入的 provide（如业务 composable 依赖的 key） */
  provide?: Record<string | symbol, unknown>
  /** 组件 props（透传给 mount） */
  props?: Record<string, unknown>
  /** 插槽（透传给 mount） */
  slots?: Record<string, Component>
  /** 需要替换的子组件（布局测试只关注根容器自身行为时使用） */
  stubs?: Record<string, Component | boolean>
  /** 额外注册的指令，与默认 v-auth / v-perms 合并（同名覆盖） */
  directives?: Record<string, Directive>
}

export interface MountWithPluginsResult {
  wrapper: VueWrapper
  router: Router
  /** 测试 Pinia 实例：用例内可用 useXxxStore(pinia) 拿到 store 做断言/驱动 */
  pinia: Pinia
}

/**
 * 组件测试统一挂载入口：一次注入 Pinia（createTestingPinia）、
 * memory-history router、view-ui-plus 与权限指令（v-auth / v-perms），
 * 避免每个用例重复装配；业务组件可无告警直接挂载。
 * 组件卸载由 tests/setup.ts 的 enableAutoUnmount(afterEach) 统一处理。
 */
export async function mountWithPlugins(
  component: Component,
  options: MountWithPluginsOptions = {},
): Promise<MountWithPluginsResult> {
  const pinia = createTestingPinia({
    initialState: options.initialState,
    stubActions: options.stubActions ?? true,
    createSpy: vi.fn,
  })

  const router = createRouter({
    history: createMemoryHistory(),
    // 兜底通配路由：空路由表会让 vue-router 对初始 '/' 产生 No match 警告
    routes: options.routes?.length
      ? options.routes
      : [{ path: '/:pathMatch(.*)*', component: defineComponent({ render: () => null }) }],
  })
  // 注意：空路由表下 router.isReady() 不会 resolve，故不在此处 await；
  // 需要路由就绪的用例请传入 routes 并在用例内自行 await router.isReady()。

  const wrapper = mount(component, {
    props: options.props,
    slots: options.slots,
    global: {
      stubs: options.stubs,
      plugins: [pinia, router, ViewUIPlus],
      directives: {
        auth: authDirective,
        perms: permsDirective,
        ...options.directives,
      },
      provide: options.provide,
    },
  })

  return { wrapper, router, pinia }
}
