/**
 * ReTableToolbar —— 表格工具栏（组件 B / T7）。
 *
 * @example
 * ```vue
 * <ReTableToolbar
 *   v-model:columns="columns"
 *   v-model:size="size"
 *   storage-key="user-table"
 *   @refresh="reload"
 * >
 *   <Table :columns="columns" :size="size" ... />
 * </ReTableToolbar>
 * ```
 */
import { withInstall } from '@/components/shared/withInstall'
import ReTableToolbar from './src/re-table-toolbar.vue'
import type {
  ReTableToolbarInstance,
  ReTableToolbarProps,
  TableBarSnapshot,
  TableDensity,
} from './src/types'

export type { ReTableToolbarInstance, ReTableToolbarProps, TableBarSnapshot, TableDensity }
export const ReTableToolbarComponent = withInstall(ReTableToolbar, 'ReTableToolbar')
export default ReTableToolbarComponent
