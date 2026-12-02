/** 业务组件共享基建统一出口 */
export { withInstall } from './withInstall'
export type { WithInstall } from './withInstall'

export { useTableState } from './useTableState'
export type { UseTableStateOptions, UseTableStateReturn } from './useTableState'

export { useFormState } from './useFormState'
export type { FormModel, UseFormStateOptions, UseFormStateReturn } from './useFormState'

export { useDictAdapter, mapDictVoToItem, mapDictVoList } from './useDictAdapter'
export type { DictFetcher, UseDictAdapterOptions, UseDictAdapterReturn } from './useDictAdapter'

export { usePermissionSafe } from './usePermissionSafe'

export { loadDictItems, getDictItems, matchDictLabel, isDictPending } from './dictLoader'

export { normalizeRenderResult, wrapRenderResult } from './renderContent'
