import { describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { createPinia, defineStore, setActivePinia } from 'pinia'

/**
 * 框架冒烟用例：验证 Vitest + jsdom + @vue/test-utils + Pinia 全链路可用。
 * 该用例不依赖任何业务源码，工程初始化后即可运行，用于快速定位基建问题。
 */
describe('测试框架冒烟', () => {
  it('基础断言可用', () => {
    expect(1 + 1).toBe(2)
    expect({ ok: true }).toEqual({ ok: true })
  })

  it('jsdom 环境可用', () => {
    expect(document).toBeDefined()
    const el = document.createElement('div')
    el.setAttribute('data-testid', 'smoke')
    document.body.appendChild(el)
    expect(el.getAttribute('data-testid')).toBe('smoke')
    el.remove()
  })

  it('@vue/test-utils 可挂载组件并响应交互', async () => {
    const Counter = defineComponent({
      setup() {
        const count = ref(0)
        return () =>
          h(
            'button',
            {
              'data-testid': 'counter',
              onClick: () => count.value++,
            },
            `count: ${count.value}`,
          )
      },
    })

    const wrapper = mount(Counter)
    const button = wrapper.get('[data-testid="counter"]')

    expect(button.text()).toBe('count: 0')
    await button.trigger('click')
    expect(button.text()).toBe('count: 1')
  })

  it('Pinia store 可创建并调用 action', () => {
    setActivePinia(createPinia())

    const useSmokeStore = defineStore('smoke', {
      state: () => ({ value: 0 }),
      actions: {
        increment() {
          this.value++
        },
      },
    })

    const store = useSmokeStore()
    store.increment()
    expect(store.value).toBe(1)
  })
})
