/**
 * ProForm —— schema 驱动表单（组件 B / T9）。
 *
 * @example
 * ```vue
 * <ProForm
 *   v-model="form"
 *   :schema="[
 *     { field: 'name', label: '姓名', component: 'input',
 *       rules: [{ required: true, message: '姓名必填' }] },
 *     { field: 'status', label: '状态', component: 'dictSelect', dictCode: 'sys_normal_disable' },
 *     { field: 'remark', label: '备注', component: 'textarea' },
 *   ]"
 *   @submit="handleSubmit"
 * />
 * ```
 */
import { withInstall } from '@/components/shared/withInstall'
import ProForm from './src/pro-form.vue'
import type { ProFormInstance, ProFormPayload, ProFormProps } from './src/types'

export type { ProFormInstance, ProFormPayload, ProFormProps }
export const ProFormComponent = withInstall(ProForm, 'ProForm')
export default ProFormComponent
