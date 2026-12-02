/**
 * DictSelect —— 字典下拉选择器（组件 B / T12）。
 *
 * @example
 * ```vue
 * <DictSelect v-model="form.status" dict-code="sys_normal_disable" />
 * <DictSelect v-model="form.tag" :local-options="staticItems" multiple />
 * ```
 */
import { withInstall } from '@/components/shared/withInstall'
import DictSelect from './src/dict-select.vue'
import type { DictSelectInstance, DictSelectProps, DictSelectValue } from './src/types'

export type { DictSelectInstance, DictSelectProps, DictSelectValue }
export const DictSelectComponent = withInstall(DictSelect, 'DictSelect')
export default DictSelectComponent
