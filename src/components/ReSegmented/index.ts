import { withInstall } from '@/components/shared/withInstall'
import ReSegmented from './src/re-segmented.vue'

/** ReSegmented：分段控制器组件 */
export const ReSegmentedComponent = withInstall(ReSegmented, 'ReSegmented')
export default ReSegmentedComponent

export type {
  ReSegmentedProps,
  SegmentedOption,
  SegmentedOptionInput,
  SegmentedSize,
} from './src/types'
