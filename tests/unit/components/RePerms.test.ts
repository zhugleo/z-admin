/**
 * RePerms 组件两态测试（账号数据式权限，renderless）
 *
 * 有/无权限均断言插槽渲染；覆盖数组 AND、超管通配、
 * user store permissions 响应式联动与 value prop 变化重求值。
 */
import { defineComponent, h, nextTick } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import RePerms from '@/components/RePerms'
import { useUserStore } from '@/store/modules/user'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

// mock 真实 router：RePerms → usePermission → import './index'，
// 用轻量 stub 隔离真实路由引擎（hasPerms 只读 user store，不读路由）。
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

async function mountRePerms(value: string | string[], permissions: string[] = []) {
  return mountWithPlugins(RePerms, {
    props: { value },
    slots: { default: SlotContent },
    initialState: { user: { permissions } },
  })
}

describe('RePerms 组件（renderless 权限包裹）', () => {
  beforeEach(() => {
    // 无全局状态需重置：permissions 由各用例 initialState 预置
  })

  it('有权限：渲染默认插槽，且不产生包裹 DOM（renderless）', async () => {
    const { wrapper } = await mountRePerms(AUTH_CODE, [AUTH_CODE])
    expect(wrapper.find('[data-testid="slot"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="slot"]').text()).toBe('secret')
    // renderless：除插槽内容外无任何包裹 DOM（无 div/包裹层）
    expect(wrapper.find('div').exists()).toBe(false)
  })

  it('无权限：插槽不渲染', async () => {
    const { wrapper } = await mountRePerms(AUTH_CODE, [VIEW_CODE])
    expect(wrapper.find('[data-testid="slot"]').exists()).toBe(false)
  })

  it('permissions 为空：插槽不渲染', async () => {
    const { wrapper } = await mountRePerms(AUTH_CODE, [])
    expect(wrapper.find('[data-testid="slot"]').exists()).toBe(false)
  })

  it('数组 AND：全部命中渲染，部分命中不渲染', async () => {
    const granted = await mountRePerms([AUTH_CODE, VIEW_CODE], [AUTH_CODE, VIEW_CODE])
    expect(granted.wrapper.find('[data-testid="slot"]').exists()).toBe(true)
    await granted.wrapper.unmount()

    const partial = await mountRePerms([AUTH_CODE, VIEW_CODE], [AUTH_CODE])
    expect(partial.wrapper.find('[data-testid="slot"]').exists()).toBe(false)
  })

  it('空数组权限码：不渲染', async () => {
    const { wrapper } = await mountRePerms([], [AUTH_CODE])
    expect(wrapper.find('[data-testid="slot"]').exists()).toBe(false)
  })

  it('超管码 *:*:* 放行任意权限码', async () => {
    const { wrapper } = await mountRePerms('any:code:here', ['*:*:*'])
    expect(wrapper.find('[data-testid="slot"]').exists()).toBe(true)
  })

  it('响应式：permissions 变化后自动重渲染', async () => {
    const { wrapper, pinia } = await mountRePerms(AUTH_CODE, [])
    expect(wrapper.find('[data-testid="slot"]').exists()).toBe(false)

    const userStore = useUserStore(pinia)
    userStore.permissions = [AUTH_CODE]
    await nextTick()
    expect(wrapper.find('[data-testid="slot"]').exists()).toBe(true)

    userStore.permissions = []
    await nextTick()
    expect(wrapper.find('[data-testid="slot"]').exists()).toBe(false)
  })

  it('value prop 变化：重新求值显隐', async () => {
    const { wrapper } = await mountRePerms(AUTH_CODE, [AUTH_CODE, VIEW_CODE])
    expect(wrapper.find('[data-testid="slot"]').exists()).toBe(true)

    await wrapper.setProps({ value: 'sys:missing:x' })
    expect(wrapper.find('[data-testid="slot"]').exists()).toBe(false)

    await wrapper.setProps({ value: VIEW_CODE })
    expect(wrapper.find('[data-testid="slot"]').exists()).toBe(true)
  })
})
