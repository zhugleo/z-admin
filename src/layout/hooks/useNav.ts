/**
 * 导航中枢 hook：折叠/全屏/路由跳转/用户菜单/菜单高亮路径解析。
 * 所有 store 访问收敛在此 hook，组件不直接访问 store。
 * 只读取权限层已过滤的 wholeMenus，不判定 roles/auths。
 */
import { computed, type CSSProperties } from 'vue'
import { storeToRefs } from 'pinia'
import { useRoute, useRouter } from 'vue-router'
import { useFullscreen } from '@vueuse/core'
import { useAppStore } from '@/store/modules/app'
import { useUserStore } from '@/store/modules/user'
import { useSettingsStore } from '@/store/modules/settings'
import { usePermissionStore } from '@/store/modules/permission'
import { useThemeStore } from '@/store/modules/theme'
import type { RouteVO } from '@/types/api'
import type { PermissionRouteMeta } from '@/types/permission'

/** 路径是否为空 */
function isEmptyPath(value: unknown): boolean {
  return value === undefined || value === null || value === ''
}

export function useNav() {
  const route = useRoute()
  const router = useRouter()
  const appStore = useAppStore()
  const userStore = useUserStore()
  const settingsStore = useSettingsStore()
  const permissionStore = usePermissionStore()
  const themeStore = useThemeStore()

  const { sidebar, device } = storeToRefs(appStore)
  const { title } = storeToRefs(settingsStore)
  const { layout } = storeToRefs(themeStore)
  const { wholeMenus } = storeToRefs(permissionStore)

  const { isFullscreen, toggle } = useFullscreen()

  /** 侧栏是否折叠 */
  const isCollapse = computed(() => !sidebar.value.opened)

  /** 用户名：昵称优先，回退用户名 */
  const username = computed(() => userStore.nickname || userStore.username)

  /** 动态文档标题 */
  function changeTitle(meta: PermissionRouteMeta): void {
    if (!meta) return
    document.title = title.value ? `${meta.title ?? ''} | ${title.value}` : (meta.title ?? '')
  }

  /** 切换侧栏折叠 */
  function toggleSideBar(): void {
    appStore.toggleSidebar()
    appStore.setClickCollapse(true)
  }

  /** 退出登录（委托用户 store，判定逻辑不在布局） */
  function logout(): void {
    userStore.reset()
    void router.push('/login')
  }

  /** 菜单高亮路径：meta.activePath 优先，回退 route.path（纯展示，不鉴权） */
  const defaultActive = computed(() => {
    const activePath = route.meta.activePath
    return !isEmptyPath(activePath) ? (activePath as string) : route.path
  })

  /** 菜单项渲染样式（供 SidebarItem 复用） */
  const menuItemStyle = computed<CSSProperties>(() => ({
    display: 'flex',
    alignItems: 'center',
    overflow: 'hidden',
    width: '100%',
  }))

  /**
   * 解析父级菜单路径集合（供 mix 模式取子菜单）。
   * 只读 wholeMenus，不改写权限数据。
   */
  function getParentPaths(path: string, menus: RouteVO[] = wholeMenus.value): string[] {
    const result: string[] = []
    const walk = (list: RouteVO[], chain: string[]): void => {
      list.forEach(item => {
        if (item.path === path) result.push(...chain)
        if (item.children?.length) walk(item.children, [...chain, item.path])
      })
    }
    walk(menus, [])
    return result
  }

  /** 按路径查找菜单节点（只读） */
  function findRouteByPath(path: string, menus: RouteVO[] = wholeMenus.value): RouteVO | undefined {
    for (const item of menus) {
      if (item.path === path) return item
      if (item.children?.length) {
        const found = findRouteByPath(path, item.children)
        if (found) return found
      }
    }
    return undefined
  }

  function joinMenuPath(base: string, path: string): string {
    if (path.startsWith('/')) return path
    return `${base.replace(/\/$/, '')}/${path}`
  }

  /** 路由属于哪个一级菜单；命中最长前缀，'/' 兜底（与 mix 模式一致） */
  function getTopPath(path: string, menus: RouteVO[] = wholeMenus.value): string {
    const top = [...menus]
      .sort((a, b) => b.path.length - a.path.length)
      .find(item => item.path === path || item.path === '/' || path.startsWith(`${item.path}/`))
    return top?.path ?? ''
  }

  /**
   * 一级菜单在 DOM 上真正的 name：单子项会被 SidebarItem 折叠成叶子，
   * 例如首页 '/' + '/welcome' 渲染出的 data-menu-path 是 '/welcome'，不是 '/'.
   * 顶部横向滚动与竖向折叠态必须按这个值找节点，否则会滚不到。
   */
  function getTopMenuPath(path: string, menus: RouteVO[] = wholeMenus.value): string {
    const top = [...menus]
      .sort((a, b) => b.path.length - a.path.length)
      .find(item => item.path === path || item.path === '/' || path.startsWith(`${item.path}/`))
    if (!top) return ''

    let item = top
    let base = ''
    let children = (item.children ?? []).filter(child => child.meta?.showLink !== false)
    while (children.length === 1 && item.meta?.showParent !== true && item.path !== path) {
      base = joinMenuPath(base, item.path)
      item = children[0]
      children = (item.children ?? []).filter(child => child.meta?.showLink !== false)
    }
    return joinMenuPath(base, item.path)
  }

  /**
   * 按 SidebarItem 的渲染规则求需要展开的祖先菜单名。
   * getParentPaths 只匹配原始 item.path；单子项父级被折叠成叶子时，
   * 菜单项的 name 实际是子项路径，这里按同样规则跳过那层，避免滚到不存在的 Submenu。
   */
  function getMenuAncestors(path: string, menus: RouteVO[] = wholeMenus.value): string[] {
    const chain: string[] = []
    const walk = (list: RouteVO[], base: string, parents: string[]): boolean => {
      for (const item of list) {
        const full = joinMenuPath(base, item.path)
        if (full === path) {
          chain.push(...parents)
          return true
        }
        const children = (item.children ?? []).filter(child => child.meta?.showLink !== false)
        if (!children.length) continue
        // 单子项且不强制显示父级：SidebarItem 不渲染 Submenu，这一层不进 open-names
        if (children.length === 1 && item.meta?.showParent !== true) {
          if (walk(children, full, parents)) return true
          continue
        }
        if (walk(children, full, [...parents, full])) return true
      }
      return false
    }
    walk(menus, '', [])
    return chain
  }

  return {
    route,
    router,
    title,
    layout,
    device,
    sidebar,
    isCollapse,
    isFullscreen,
    wholeMenus,
    username,
    userAvatar: computed(() => userStore.avatar),
    defaultActive,
    menuItemStyle,
    toggle,
    changeTitle,
    toggleSideBar,
    logout,
    getParentPaths,
    getTopPath,
    getTopMenuPath,
    getMenuAncestors,
    findRouteByPath,
  }
}
