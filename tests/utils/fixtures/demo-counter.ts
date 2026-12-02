/**
 * mountWithPlugins 测试夹具：带 Pinia store 的计数器组件。
 * 独立成文件以满足 vue/one-component-per-file（一个文件只定义一个组件）。
 */
import { defineComponent, h } from 'vue'
import { defineStore } from 'pinia'

export const useDemoStore = defineStore('demo-mount', {
  state: () => ({ count: 0 }),
  actions: {
    increment() {
      this.count++
    },
  },
})

export const DemoCounter = defineComponent({
  name: 'DemoCounter',
  setup() {
    const store = useDemoStore()
    return () =>
      h('div', {}, [
        h('span', { 'data-testid': 'count' }, String(store.count)),
        h('button', { 'data-testid': 'inc', onClick: () => store.increment() }, 'inc'),
      ])
  },
})
