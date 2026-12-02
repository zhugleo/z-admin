import { withInstall } from '@/components/shared/withInstall'
import ReText from './src/re-text.vue'

/** ReText：语义化纯展示文本组件 */
export const ReTextComponent = withInstall(ReText, 'ReText')
export default ReTextComponent

export type { ReTextProps, TextType } from './src/types'
