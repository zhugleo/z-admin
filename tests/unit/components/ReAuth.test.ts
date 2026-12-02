/**
 * ReAuth 组件两态测试（路由声明式权限，renderless）
 *
 * 有/无权限均断言插槽渲染；覆盖数组 AND、超管通配、
 * 路由 meta.auths 响应式联动与 value prop 变化重求值。
 */
import { defineComponent, h, nextTick } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ReAuth from '@/components/ReAuth'
import { router } from '@/router/index'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

// mock 真实 router：ReAuth → usePermission → router.currentRoute.meta.auths
vi.mock('@/router/index', async () => {
  const { ref: vueRef } = await import('vue')
  return { router: { currentRoute: vueRef({ meta: {} }) } }
})

const AUTH_CODE = 'sys:user:add'
const VIEW_CODE = 'sys:view:read'

/** 默认插槽内容组件（一文件一组件，供各用例复用） */
const SlotContent = defineComponent({
  name: 'SlotContent',
  render: () => h('span', { 'data-testid': 'slot' }, 'secret'),
})

function setRouteAuths(auths: string[] | undefined): void {
  router.currentRoute.value.meta.auths = auths
}

async function mountReAuth(value: string | string[]) {
  return mountWithPlugins(ReAuth, {
    props: { value },
    slots: { default: SlotContent },
  })
}

describe('ReAuth 组件（renderless 权限包裹）', () => {
  beforeEach(() => {
    setRouteAuths(undefined)
  })

  it('有权限：渲染默认插槽，且不产生包裹 DOM（renderless）', async () => {
    setRouteAuths([AUTH_CODE])
    const { wrapper } = await mountReAuth(AUTH_CODE)
    expect(wrapper.find('[data-testid="slot"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="slot"]').text()).toBe('secret')
    // renderless：除插槽内容外无任何包裹 DOM（无 div/包裹层）
    expect(wrapper.find('div').exists()).toBe(false)
  })

  it('无权限：插槽不渲染', async () => {
    setRouteAuths([VIEW_CODE])
    const { wrapper } = await mountReAuth(AUTH_CODE)
    expect(wrapper.find('[data-testid="slot"]').exists()).toBe(false)
  })

  it('meta.auths 缺失：插槽不渲染（无声明即不授权）', async () => {
    setRouteAuths(undefined)
    const { wrapper } = await mountReAuth(AUTH_CODE)
    expect(wrapper.find('[data-testid="slot"]').exists()).toBe(false)
  })

  it('数组 AND：全部命中渲染，部分命中不渲染', async () => {
    setRouteAuths([AUTH_CODE, VIEW_CODE])
    const granted = await mountReAuth([AUTH_CODE, VIEW_CODE])
    expect(granted.wrapper.find('[data-testid="slot"]').exists()).toBe(true)
    await granted.wrapper.unmount()

    setRouteAuths([AUTH_CODE])
    const partial = await mountReAuth([AUTH_CODE, VIEW_CODE])
    expect(partial.wrapper.find('[data-testid="slot"]').exists()).toBe(false)
  })

  it('空数组权限码：不渲染', async () => {
    setRouteAuths([AUTH_CODE])
    const { wrapper } = await mountReAuth([])
    expect(wrapper.find('[data-testid="slot"]').exists()).toBe(false)
  })

  it('超管码 *:*:* 放行任意权限码', async () => {
    setRouteAuths(['*:*:*'])
    const { wrapper } = await mountReAuth('any:code:here')
    expect(wrapper.find('[data-testid="slot"]').exists()).toBe(true)
  })

  it('响应式：meta.auths 变化后自动重渲染', async () => {
    setRouteAuths([])
    const { wrapper } = await mountReAuth(AUTH_CODE)
    expect(wrapper.find('[data-testid="slot"]').exists()).toBe(false)

    setRouteAuths([AUTH_CODE])
    await nextTick()
    expect(wrapper.find('[data-testid="slot"]').exists()).toBe(true)
  })

  it('value prop 变化：重新求值显隐', async () => {
    setRouteAuths([AUTH_CODE])
    const { wrapper } = await mountReAuth(AUTH_CODE)
    expect(wrapper.find('[data-testid="slot"]').exists()).toBe(true)

    await wrapper.setProps({ value: 'sys:missing:x' })
    expect(wrapper.find('[data-testid="slot"]').exists()).toBe(false)

    await wrapper.setProps({ value: VIEW_CODE })
    expect(wrapper.find('[data-testid="slot"]').exists()).toBe(false)
  })
})
