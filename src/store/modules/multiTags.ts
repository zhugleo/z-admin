/**
 * multiTags store：多标签页状态 + actions
 *
 * actions 签名严格实现 store.d.ts 的 MultiTagsActions；
 * 标签唯一标识统一为路由 path；缓存开启时持久化到 localStorage。
 */
import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { RouteVO } from '@/types/api'
import type { MultiTag, MultiTagsActions } from '@/types/store'
import { storageLocal } from '@/utils/storage'

/** 标签页本地缓存 key */
const TAGS_CACHE_KEY = 'z-admin-tags'

/**
 * 「用户主动取消固定」名单 key
 *
 * 路由 meta 的 `fixedTag` 只是**默认值**：页面第一次变成标签时按它初始化。
 * 用户在标签右键里点了取消固定，这个意图必须比默认值更强，否则标签一关一开
 * （`addTag` 重新用 route.meta 造标签）就又固定回去了。
 * 单独存一份、且不受 `multiTagsCache` 开关影响——它是用户偏好，不是缓存。
 */
const UNPINNED_KEY = 'z-admin-tags-unpinned'

/**
 * 标签数量上限（**不含**常驻标签，即首页不计数）
 *
 * 超出时由 `useTag.addCurrentTag` 按打开顺序淘汰最旧的普通标签
 * （用户手动固定的标签不淘汰，避免把人家钉住的页签踢掉）。
 */
export const MAX_TAG_COUNT = 10

/** 常驻标签：固定在标签栏第一位，不可关闭、不可取消固定、不计入上限 */
function isAffix(tag: MultiTag): boolean {
  return tag.meta?.affix === true
}

/** 常驻标签永远排在首位，其余标签保持原有相对顺序 */
function sortAffixFirst(list: MultiTag[]): MultiTag[] {
  return [...list.filter(isAffix), ...list.filter(tag => !isAffix(tag))]
}

/** 从本地存储读取标签；解析异常时返回空列表 */
function loadTags(): MultiTag[] {
  const cached = storageLocal.getItem<MultiTag[]>(TAGS_CACHE_KEY)
  return Array.isArray(cached) ? cached : []
}

/** 从本地存储读取「已取消固定」名单；解析异常时返回空数组 */
function loadUnpinned(): string[] {
  const cached = storageLocal.getItem<string[]>(UNPINNED_KEY)
  return Array.isArray(cached) ? cached : []
}

/** 将后端路由 DTO 转换为标签记录 */
function routeToTag(route: RouteVO): MultiTag {
  return {
    path: route.path,
    name: route.name,
    meta: route.meta,
    query: {},
    params: {},
  }
}

/** 递归收集所有路由的 path */
function collectPaths(routes: RouteVO[]): string[] {
  const paths: string[] = []
  const walk = (list: RouteVO[]): void => {
    list.forEach(route => {
      paths.push(route.path)
      if (route.children) walk(route.children)
    })
  }
  walk(routes)
  return paths
}

/** multiTags store（setup 写法） */
export const useMultiTagsStore = defineStore('multiTags', () => {
  const multiTags = ref<MultiTag[]>(loadTags())
  const multiTagsCache = ref(false)
  /**
   * 用户主动取消过固定的 path 名单。
   * 标签被关掉再打开时，`addTag` / `syncWithRoutes` 会据此压掉路由 meta 的默认固定态。
   */
  const unpinnedPaths = ref<string[]>(loadUnpinned())

  /** 持久化当前标签（仅在缓存开启时写入） */
  function persist(): void {
    if (multiTagsCache.value) storageLocal.setItem(TAGS_CACHE_KEY, multiTags.value)
  }

  /** 该 path 是否被用户取消过固定 */
  function isUnpinned(path: string): boolean {
    return unpinnedPaths.value.includes(path)
  }

  /** 记录用户对某个 path 的固定意图：固定则撤销覆盖，取消固定则写入覆盖 */
  function rememberPinIntent(path: string, pinned: boolean): void {
    const next = new Set(unpinnedPaths.value)
    if (pinned) next.delete(path)
    else next.add(path)
    unpinnedPaths.value = [...next]
    storageLocal.setItem(UNPINNED_KEY, unpinnedPaths.value)
  }

  /** 按用户意图压掉默认固定态（只影响 false 方向，常驻标签的 affix 不受影响） */
  function respectPinIntent(tag: MultiTag): MultiTag {
    if (tag.meta?.fixedTag !== true || !isUnpinned(tag.path)) return tag
    return { ...tag, meta: { ...tag.meta, fixedTag: false } }
  }

  const addTag: MultiTagsActions['addTag'] = tag => {
    if (multiTags.value.some(item => item.path === tag.path)) return
    multiTags.value = sortAffixFirst([...multiTags.value, respectPinIntent(tag)])
    persist()
  }

  const closeTag: MultiTagsActions['closeTag'] = path => {
    // 常驻标签（首页）不可关闭：数据层兜底，UI 层也不给关闭入口
    if (multiTags.value.some(item => item.path === path && isAffix(item))) return
    multiTags.value = multiTags.value.filter(item => item.path !== path)
    persist()
  }

  const closeOtherTags: MultiTagsActions['closeOtherTags'] = path => {
    multiTags.value = multiTags.value.filter(
      item => item.path === path || isAffix(item) || item.meta.fixedTag === true,
    )
    persist()
  }

  const closeAllTags: MultiTagsActions['closeAllTags'] = () => {
    multiTags.value = multiTags.value.filter(item => isAffix(item) || item.meta.fixedTag === true)
    persist()
  }

  const refreshTag: MultiTagsActions['refreshTag'] = path => {
    multiTags.value = multiTags.value.map(item => (item.path === path ? { ...item } : item))
    persist()
  }

  const pinTag: MultiTagsActions['pinTag'] = (path, pinned) => {
    // 先记用户意图：即便这个标签随后被关掉，重新打开也不该回到默认固定态
    if (multiTags.value.some(item => item.path === path && !isAffix(item))) {
      rememberPinIntent(path, pinned)
    }
    multiTags.value = multiTags.value.map(item =>
      // 常驻标签的固定态是路由 meta 决定的，不允许运行时取消
      item.path === path && !isAffix(item)
        ? { ...item, meta: { ...item.meta, fixedTag: pinned } }
        : item,
    )
    persist()
  }

  const updateTag: MultiTagsActions['updateTag'] = (path, patch) => {
    multiTags.value = multiTags.value.map(item =>
      item.path === path ? { ...item, ...patch } : item,
    )
    persist()
  }

  const moveTag: MultiTagsActions['moveTag'] = (fromIndex, toIndex) => {
    const next = [...multiTags.value]
    if (fromIndex < 0 || fromIndex >= next.length || toIndex < 0 || toIndex >= next.length) {
      return
    }
    // 常驻标签不可拖拽；普通标签也拖不到它前面（排序时会被顶回第一位）
    if (next[fromIndex] && isAffix(next[fromIndex])) return
    const [moved] = next.splice(fromIndex, 1)
    if (moved) next.splice(toIndex, 0, moved)
    multiTags.value = sortAffixFirst(next)
    persist()
  }

  const setMultiTagsCache: MultiTagsActions['setMultiTagsCache'] = enabled => {
    multiTagsCache.value = enabled
    if (enabled) storageLocal.setItem(TAGS_CACHE_KEY, multiTags.value)
    else storageLocal.removeItem(TAGS_CACHE_KEY)
  }

  const syncWithRoutes: MultiTagsActions['syncWithRoutes'] = routes => {
    const validPaths = new Set(collectPaths(routes))
    const kept = multiTags.value.filter(tag => validPaths.has(tag.path))

    const fixedTags: MultiTag[] = []
    const walk = (list: RouteVO[]): void => {
      list.forEach(route => {
        if (route.meta.fixedTag === true && !kept.some(tag => tag.path === route.path)) {
          // 用户取消过固定的页面仍然补进来，只是不再带默认固定态
          fixedTags.push(respectPinIntent(routeToTag(route)))
        }
        if (route.children) walk(route.children)
      })
    }
    walk(routes)

    multiTags.value = sortAffixFirst([...kept, ...fixedTags])
    persist()
  }

  const actions: MultiTagsActions = {
    addTag,
    closeTag,
    closeOtherTags,
    closeAllTags,
    refreshTag,
    pinTag,
    updateTag,
    moveTag,
    setMultiTagsCache,
    syncWithRoutes,
  }

  return { multiTags, multiTagsCache, unpinnedPaths, ...actions }
})

/** 兼容旧代码的 hook 入口 */
export function useMultiTagsStoreHook(): ReturnType<typeof useMultiTagsStore> {
  return useMultiTagsStore()
}
