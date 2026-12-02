/**
 * 标签页 hook：标签增删改关/固定/刷新与路由联动。
 * 所有 store 访问收敛于此；标签数据源为 multiTags store（由权限层 syncWithRoutes 对齐）。
 * 布局只消费已过滤数据，不自行判定 roles/auths。
 */
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useRoute, useRouter } from 'vue-router'
import { MAX_TAG_COUNT, useMultiTagsStore } from '@/store/modules/multiTags'
import { usePermissionStore } from '@/store/modules/permission'
import { useSettingsStore } from '@/store/modules/settings'
import type { MultiTag } from '@/types/store'

/** 由当前路由构造标签快照 */
function routeToTag(route: ReturnType<typeof useRoute>): MultiTag {
  return {
    path: route.path,
    name: typeof route.name === 'string' ? route.name : '',
    meta: { ...route.meta },
    query: { ...route.query },
    params: { ...route.params },
  }
}

export function useTag() {
  const route = useRoute()
  const router = useRouter()
  const multiTagsStore = useMultiTagsStore()
  const permissionStore = usePermissionStore()
  const settingsStore = useSettingsStore()
  const { multiTags } = storeToRefs(multiTagsStore)
  const { hideTabs } = storeToRefs(settingsStore)

  /** 是否显示标签栏（settings.hideTabs 为 true 时隐藏） */
  const showTags = computed(() => !hideTabs.value)

  /** 当前激活标签路径 */
  const activeTagPath = computed(() => route.path)

  /** 常驻标签（首页）：固定第一位，不可关闭/不可取消固定/不计数 */
  const affixTag = computed(() => multiTags.value.find(tag => tag.meta?.affix === true))

  /** 常驻标签之外的标签数量（标签管理面板展示 n / 上限） */
  const normalTagCount = computed(
    () => multiTags.value.filter(tag => tag.meta?.affix !== true).length,
  )

  /**
   * 数量上限淘汰：常驻标签不计数，超出上限时按打开顺序淘汰最旧的普通标签。
   * 用户手动固定的标签与当前激活标签不淘汰（宁可短暂超限，也不能把正在看的页关掉）；
   * 淘汰时同步清掉它的 keep-alive 缓存，避免缓存条目残留。
   */
  function trimExceededTags(): void {
    const normal = multiTags.value.filter(tag => tag.meta?.affix !== true)
    const excess = normal.length - MAX_TAG_COUNT
    if (excess <= 0) return
    normal
      .filter(tag => tag.meta.fixedTag !== true && tag.path !== route.path)
      .slice(0, excess)
      .forEach(tag => {
        if (tag.name) permissionStore.cacheOperate('delete', tag.name)
        multiTagsStore.closeTag(tag.path)
      })
  }

  /** 新增当前路由标签（已存在则不重复） */
  function addCurrentTag(): void {
    // fixedTag / title 等来自 meta（权限层已规整），布局只读
    // iframe 页（frameSrc）也是正经页面，照常进标签栏；只有刷新中转页不记标签
    if (route.meta.hideTag) return
    multiTagsStore.addTag(routeToTag(route))
    trimExceededTags()
  }

  /** 关闭标签并在关闭当前标签时跳转相邻标签（同步清理 keep-alive 缓存） */
  function closeTag(path: string): void {
    const index = multiTags.value.findIndex(tag => tag.path === path)
    const target = multiTags.value[index]
    if (target?.name) permissionStore.cacheOperate('delete', target.name)
    multiTagsStore.closeTag(path)
    if (path === route.path) {
      const next = multiTags.value[index] ?? multiTags.value[index - 1]
      if (next) void router.push(next.path)
    }
  }

  function closeOtherTags(path: string): void {
    multiTagsStore.closeOtherTags(path)
  }

  function closeAllTags(): void {
    multiTagsStore.closeAllTags()
    void router.push('/')
  }

  /**
   * 刷新标签：先移除 keep-alive 缓存再重建（通过 replace 到重定向中转，
   * 回跳时路由守卫会重新 add 缓存）。
   */
  function refreshTag(path: string): void {
    const target = multiTags.value.find(tag => tag.path === path)
    if (target?.name) permissionStore.cacheOperate('delete', target.name)
    multiTagsStore.refreshTag(path)
    if (path === route.path) {
      void router.replace({ path: '/redirect' + route.fullPath })
    }
  }

  function pinTag(path: string, pinned: boolean): void {
    multiTagsStore.pinTag(path, pinned)
  }

  function moveTag(fromIndex: number, toIndex: number): void {
    multiTagsStore.moveTag(fromIndex, toIndex)
  }

  return {
    route,
    router,
    multiTags,
    showTags,
    activeTagPath,
    affixTag,
    normalTagCount,
    tagLimit: MAX_TAG_COUNT,
    addCurrentTag,
    closeTag,
    closeOtherTags,
    closeAllTags,
    refreshTag,
    pinTag,
    moveTag,
  }
}
