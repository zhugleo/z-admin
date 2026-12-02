import { withInstall } from '@/components/shared/withInstall'
import ReCol from './src/re-col.vue'

/** ReCol：栅格列组件（需置于 view-ui-plus Row 内） */
export const ReColComponent = withInstall(ReCol, 'ReCol')
export default ReColComponent

export type { ReColProps, ReColResponsive, ReColResponsiveConfig } from './src/types'
