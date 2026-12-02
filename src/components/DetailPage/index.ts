/**
 * DetailPage —— 详情描述列表（组件 B / T10）。
 *
 * @example
 * ```vue
 * <DetailPage
 *   title="用户详情"
 *   :data="detail"
 *   :items="[
 *     { field: 'username', label: '账号' },
 *     { field: 'status', label: '状态', render: ({ value }) => h(Tag, null, () => value) },
 *     { field: 'remark', label: '备注', ellipsis: true, tooltip: true },
 *   ]"
 * />
 * ```
 */
import { withInstall } from '@/components/shared/withInstall'
import DetailPage from './src/detail-page.vue'
import type {
  DetailItem,
  DetailPageInstance,
  DetailPageProps,
  DetailRenderContext,
} from './src/types'

export type { DetailItem, DetailPageInstance, DetailPageProps, DetailRenderContext }
export const DetailPageComponent = withInstall(DetailPage, 'DetailPage')
export default DetailPageComponent
