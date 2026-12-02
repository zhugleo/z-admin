import { createApp } from 'vue'
import App from './App.vue'
import { setupStore } from '@/store'
import router from '@/router'
import { setupDirectives } from '@/directives'
// 组件按需加载：UI 库与业务组件均由 build/onDemandComponents.ts 按模板/脚本引用注入，
// 不再 app.use 全量注册；这里只引入基础/图标/动画样式，组件样式按标签注入。
import '@/style/vendor/viewuiplus/base.css'
// Transfer 浮层（Select / Cascader / DatePicker 等）共用的白底与边框；
// 它不属于任何组件目录，按需插件按目录名注入样式时不会带上，必须在这里显式引入。
import '@/style/vendor/viewuiplus/components/select-dropdown.css'
// 主题令牌链（顺序不可颠倒）：语义变量 → 基础样式 → @theme 出口 → view-ui-plus 桥接
import './style/tokens.css'
import './style/base.css'
import './style/tailwind.css'
import './style/viewuiplus-bridge.css'
import './style/sidebar-rail.css'

const app = createApp(App)

setupStore(app)
app.use(router)
setupDirectives(app)
app.mount('#app')
