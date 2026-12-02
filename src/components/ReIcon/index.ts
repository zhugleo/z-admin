/**
 * ReIcon —— 全站唯一图标渲染入口。
 *
 * 优先级：view-ui-plus 字体图标（与 UI 库同风格）> 构建期 SVG（内置集 / 组件）> Iconify > iconfont。
 * 协议与离线方案见 docs/design/icon.md。
 */
import { withInstall } from '@/components/shared/withInstall'
import ReIcon from './src/re-icon.vue'

export const ReIconComponent = withInstall(ReIcon, 'ReIcon')
export default ReIconComponent

export { parseIcon, hasIcon } from './src/resolver'
export type { IconKind, ParsedIcon } from './src/resolver'
export { getLocalIcon, localIconNames } from './src/local'
export { addIconifyCollection, iconifyNames, isRemoteEnabled } from './src/iconify'
export type { IconifyCollection } from './src/iconify'
