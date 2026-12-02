/**
 * ProTable —— 高级表格（组件 B / T8）。
 *
 * @example
 * ```vue
 * <ProTable
 *   ref="tableRef"
 *   :columns="columns"
 *   :request="params => getUserPage(params)"
 *   :search-schema="[
 *     { field: 'keyword', label: '关键字', component: 'input' },
 *     { field: 'status', label: '状态', component: 'dictSelect', dictCode: 'sys_normal_disable' },
 *   ]"
 *   selectable
 *   @selection-change="rows => batchIds = rows.map(r => r.id)"
 * >
 *   <template #cell-username="{ row }">
 *     <a>{{ row.username }}</a>
 *   </template>
 *   <template #toolbar>
 *     <Button type="primary">新增</Button>
 *   </template>
 * </ProTable>
 * ```
 */
import { withInstall } from '@/components/shared/withInstall'
import ProTable from './src/pro-table.vue'
import type {
  ProTableInstance,
  ProTableProps,
  ProTableSearchConfig,
  ProTableSearchSlotProps,
  ProTableSortPayload,
} from './src/types'

export type {
  ProTableInstance,
  ProTableProps,
  ProTableSearchConfig,
  ProTableSearchSlotProps,
  ProTableSortPayload,
}
export const ProTableComponent = withInstall(ProTable, 'ProTable')
export default ProTableComponent
