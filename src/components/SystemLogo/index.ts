/**
 * SystemLogo —— 系统品牌标记。
 * 默认渲染主题自适应的内联 SVG Z 徽章，传入 src 时展示自定义 Logo（加载失败自动回退）。
 */
import { withInstall } from '@/components/shared/withInstall'
import SystemLogo from './src/system-logo.vue'

export const SystemLogoComponent = withInstall(SystemLogo, 'SystemLogo')
export default SystemLogoComponent
