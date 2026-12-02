/**
 * mountWithPlugins 测试夹具：依赖 view-ui-plus 全局注册的按钮组件。
 * 独立成文件以满足 vue/one-component-per-file（一个文件只定义一个组件）。
 */
import { defineComponent, h } from 'vue'

export const ViewButton = defineComponent({
  name: 'ViewButton',
  render: () => h('Button', { type: 'primary' }, 'ok'),
})
