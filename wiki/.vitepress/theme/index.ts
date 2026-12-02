import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import DemoBlock from './DemoBlock.vue'

/**
 * 文档站主题扩展。
 *
 * 不调用 app.use(ViewUiPlus)：它会全局注册 Content/Layout/Header 等组件，
 * 覆盖 VitePress 默认主题的 <Content />，导致 md 正文渲染成空的
 * <div class="ivu-layout-content">。Wiki 是纯文档，不需要全局 UI 库组件；
 * 需要示例时按需注册具名组件，不要整包 use。
 */
export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('DemoBlock', DemoBlock)
  },
} satisfies Theme
