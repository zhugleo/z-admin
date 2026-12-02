/**
 * useTableState —— ProTable 共享状态：页码、每页条数、排序、选中行、loading。
 * 纯状态管理，不 import 任何 UI 库或业务模块，供 ProTable / ReTableToolbar 消费。
 */
import { computed, ref } from 'vue'
import type { ComputedRef, Ref } from 'vue'
import type { TableSortOrder } from '@/types/components'

export interface UseTableStateOptions {
  /** 初始页码，默认 1 */
  defaultPage?: number
  /** 初始每页条数，默认 20 */
  defaultPageSize?: number
}

export interface UseTableStateReturn {
  page: Ref<number>
  pageSize: Ref<number>
  total: Ref<number>
  sortField: Ref<string>
  sortOrder: Ref<TableSortOrder>
  selection: Ref<unknown[]>
  loading: Ref<boolean>
  /** 传给 request 的分页+排序入参 */
  requestParams: ComputedRef<{
    page: number
    pageSize: number
    sortField: string
    sortOrder: TableSortOrder
  }>
  setPage: (page: number) => void
  setPageSize: (pageSize: number) => void
  setTotal: (total: number) => void
  setSelection: (selection: unknown[]) => void
  setSort: (field: string, order: TableSortOrder) => void
  reset: () => void
}

/**
 * 表格状态 composable。
 *
 * - setPageSize / setSort 会把页码重置为 1，符合中后台表格惯例；
 * - reset 恢复初始分页与排序（查询条件由 useFormState 管理，不在本 composable 内）。
 */
export function useTableState(options: UseTableStateOptions = {}): UseTableStateReturn {
  const initialPage = options.defaultPage ?? 1
  const initialPageSize = options.defaultPageSize ?? 20

  const page = ref(initialPage)
  const pageSize = ref(initialPageSize)
  const total = ref(0)
  const sortField = ref('')
  const sortOrder = ref<TableSortOrder>(false)
  const selection = ref<unknown[]>([])
  const loading = ref(false)

  const requestParams = computed(() => ({
    page: page.value,
    pageSize: pageSize.value,
    sortField: sortField.value,
    sortOrder: sortOrder.value,
  }))

  function setPage(next: number): void {
    page.value = Math.max(1, next)
  }

  function setPageSize(next: number): void {
    pageSize.value = Math.max(1, next)
    page.value = 1
  }

  function setTotal(next: number): void {
    total.value = Math.max(0, next)
  }

  function setSelection(next: unknown[]): void {
    selection.value = next
  }

  function setSort(field: string, order: TableSortOrder): void {
    sortField.value = field
    sortOrder.value = order
    page.value = 1
  }

  function reset(): void {
    page.value = initialPage
    pageSize.value = initialPageSize
    sortField.value = ''
    sortOrder.value = false
    selection.value = []
  }

  return {
    page,
    pageSize,
    total,
    sortField,
    sortOrder,
    selection,
    loading,
    requestParams,
    setPage,
    setPageSize,
    setTotal,
    setSelection,
    setSort,
    reset,
  }
}
