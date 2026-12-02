<script setup lang="ts">
/**
 * 菜单项递归渲染：消费权限层已过滤的 RouteVO（只读），
 * 依据 showLink / children / meta.title 递归构建 MenuItem / Submenu。
 *
 * 两条容易踩空的规则：
 * 1. 只有一个可见子项的父级默认折叠成叶子菜单项，此时 name 必须取**子项**路径。
 *    否则「首页」(父 / → 子 /welcome) 的 name 是 `/`，与 route.path 永远对不上，
 *    菜单永远不会进入选中态。
 * 2. view-ui-plus 的 Menu 没有 collapse 属性，无法像 el-menu 那样自动切成图标栏。
 *    `collapsed` 由菜单容器显式传入：竖向侧栏传自身折叠态，mix 二级栏与顶栏传 false，
 *    因此后两者不受「折叠菜单显示文字」设置影响，文字始终保留。
 *    未传时沿用全局侧栏状态（兼容旧调用与热更新中间态）；嵌套项渲染在飞出面板里，
 *    空间足够，文字始终保留。
 */
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { MenuItem, Submenu } from 'view-ui-plus'
import { useNav } from '@/layout/hooks/useNav'
import { useSettingsStore } from '@/store/modules/settings'
import type { RouteVO } from '@/types/api'
import MenuIcon from './MenuIcon.vue'

defineOptions({ name: 'SidebarItem' })

const props = withDefaults(
  defineProps<{
    item: RouteVO
    basePath?: string
    /** 是否为嵌套层级（子菜单内部） */
    isNest?: boolean
    /** 菜单容器是否处于折叠窄栏态；不传则沿用全局侧栏状态 */
    collapsed?: boolean
  }>(),
  { basePath: '', isNest: false, collapsed: undefined },
)

const { isCollapse, device } = useNav()
const { collapseShowText } = storeToRefs(useSettingsStore())

/**
 * 容器显式传值优先；未传时回退到全局侧栏折叠态。
 * 飞出面板里的嵌套项永远按完整宽度渲染，不参与折叠。
 */
const collapsed = computed(() => {
  const value = props.collapsed ?? (isCollapse.value && device.value !== 'mobile')
  return value && !props.isNest
})

/** 折叠态是否连文字一起展示（设置项，默认仅图标） */
const hideText = computed(() => collapsed.value && !collapseShowText.value)

/** 拼接父子路径 */
function joinPath(base: string, path: string): string {
  if (path.startsWith('/')) return path
  return `${base.replace(/\/$/, '')}/${path}`
}

/** 合并后的完整路径 */
const fullPath = computed(() => joinPath(props.basePath ?? '', props.item.path))

/** 可见子项（showLink === false 时隐藏；权限层已过滤 roles） */
const visibleChildren = computed(() =>
  (props.item.children ?? []).filter(child => child.meta?.showLink !== false),
)

/** 是否渲染为子菜单 */
const hasChildren = computed(() => visibleChildren.value.length > 0)

/** 是否强制显示父级（单子项默认折叠子级，showParent=true 时保留父级） */
const renderAsSubmenu = computed(
  () =>
    hasChildren.value && (visibleChildren.value.length > 1 || props.item.meta?.showParent === true),
)

/** 唯一可见子项：不渲染子菜单时，这个子项就是菜单项真正的落点 */
const onlyChild = computed<RouteVO | null>(() =>
  hasChildren.value && !renderAsSubmenu.value ? (visibleChildren.value[0] ?? null) : null,
)

/** 叶子节点：决定名称、标题、图标与跳转路径 */
const leaf = computed<RouteVO>(() => onlyChild.value ?? props.item)

/** 叶子完整路径 = 菜单项的 name（必须与 route.path / activePath 一致才会高亮） */
const leafPath = computed(() =>
  onlyChild.value ? joinPath(fullPath.value, onlyChild.value.path) : fullPath.value,
)

/** 叶子图标：子项优先，回退父级 */
const leafIcon = computed(() => leaf.value.meta?.icon ?? props.item.meta?.icon)

/** 叶子标题：子项优先，回退父级 */
const leafTitle = computed(() => leaf.value.meta?.title ?? props.item.meta?.title)

/**
 * 外链：meta.link 存在时把绝对 URL 交给 MenuItem 的 to/target，
 * 由库的 <a href target="_blank"> 原生行为新窗口打开，不走内部路由。
 */
const externalLink = computed(() => {
  const link = leaf.value.meta?.link
  return typeof link === 'string' && link ? link : ''
})

/** 折叠态下一级菜单的悬浮提示（飞出面板里的子项自带文字，不需要提示） */
const tip = computed(() => (collapsed.value ? leafTitle.value : undefined))
</script>

<template>
  <Submenu v-if="renderAsSubmenu" :name="fullPath" :title="tip" :data-menu-path="fullPath">
    <template #title>
      <MenuIcon :icon="item.meta?.icon" :title="item.meta?.title" />
      <span v-if="item.meta?.title && !hideText" class="menu-title ml-2 truncate">{{
        item.meta.title
      }}</span>
    </template>
    <SidebarItem
      v-for="child in visibleChildren"
      :key="child.path"
      :item="child"
      :base-path="fullPath"
      is-nest
    />
  </Submenu>

  <MenuItem
    v-else
    :name="leafPath"
    :to="externalLink || leafPath"
    :target="externalLink ? '_blank' : '_self'"
    :title="tip"
    :data-menu-path="leafPath"
  >
    <MenuIcon :icon="leafIcon" :title="leafTitle" />
    <span v-if="leafTitle && !hideText" class="menu-title ml-2 truncate">{{ leafTitle }}</span>
  </MenuItem>
</template>
