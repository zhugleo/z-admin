import { describe, expect, it } from 'vitest'
import { mountWithPlugins } from './mountWithPlugins'
import { DemoCounter, useDemoStore } from './fixtures/demo-counter'
import { ViewButton } from './fixtures/view-button'

// 组件定义抽离到 fixtures/（vue/one-component-per-file：一文件一组件），
// 本文件只负责验证 mountWithPlugins 的注入契约。

describe('mountWithPlugins', () => {
  it('注入 Pinia 并支持 initialState 预置', async () => {
    const { wrapper } = await mountWithPlugins(DemoCounter, {
      initialState: { 'demo-mount': { count: 5 } },
    })
    expect(wrapper.get('[data-testid="count"]').text()).toBe('5')
  })

  it('默认 stub actions：点击不执行真实逻辑', async () => {
    const { wrapper, pinia } = await mountWithPlugins(DemoCounter, {
      initialState: { 'demo-mount': { count: 1 } },
    })
    await wrapper.get('[data-testid="inc"]').trigger('click')
    expect(wrapper.get('[data-testid="count"]').text()).toBe('1')
    // stub 生效：action 被调用但真实逻辑未执行
    expect(useDemoStore(pinia).increment).toHaveBeenCalled()
  })

  it('注入 memory-history router，初始路径为 /', async () => {
    const { router } = await mountWithPlugins(DemoCounter)
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('注入 view-ui-plus，全局组件可渲染', async () => {
    const { wrapper } = await mountWithPlugins(ViewButton)
    expect(wrapper.find('button').exists()).toBe(true)
  })

  it('默认注册权限指令 v-auth / v-perms', async () => {
    const { wrapper } = await mountWithPlugins({ render: () => null })
    const appContext = (
      wrapper.vm as unknown as { $: { appContext: { directives: Record<string, unknown> } } }
    ).$.appContext
    expect(appContext.directives.auth).toBeTruthy()
    expect(appContext.directives.perms).toBeTruthy()
  })

  it('返回 pinia 实例，可用例内直接取 store', async () => {
    const { pinia } = await mountWithPlugins(DemoCounter, {
      initialState: { 'demo-mount': { count: 3 } },
    })
    expect(useDemoStore(pinia).count).toBe(3)
  })
})
