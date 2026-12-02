/**
 * 布局模式 hook：布局模式数据态从 theme store 读取（唯一权威），
 * 并提供响应式设备的侧栏折叠处理。
 */
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useThemeStore } from '@/store/modules/theme'
import { useAppStore } from '@/store/modules/app'

export function useLayout() {
  const themeStore = useThemeStore()
  const appStore = useAppStore()
  const { layout } = storeToRefs(themeStore)
  const { device, sidebar } = storeToRefs(appStore)

  /** 当前布局模式（vertical=左侧菜单 / mix=左侧双菜单 / horizontal=顶部菜单） */
  const layoutMode = computed(() => layout.value)

  /** 是否为混合模式 */
  const isMix = computed(() => layout.value === 'mix')
  /** 是否为横向模式 */
  const isHorizontal = computed(() => layout.value === 'horizontal')

  /** 是否显示竖向侧栏（仅 vertical 且非移动端；mix 的双菜单由 NavMix 自管） */
  const showVerticalSidebar = computed(
    () => layout.value === 'vertical' && device.value !== 'mobile',
  )

  /** 响应式断点处理：窄屏折叠侧栏，宽屏恢复（断点取 rules/DESIGN.md §7 的 md 768px） */
  function handleResize(width: number): void {
    if (width <= 768) {
      appStore.setDevice('mobile')
      appStore.setSidebarOpened(false)
    } else {
      appStore.setDevice('desktop')
      if (!sidebar.value.isClickCollapse) appStore.setSidebarOpened(width > 990)
    }
    appStore.setViewportSize(width, window.innerHeight)
  }

  return {
    layout,
    layoutMode,
    isMix,
    isHorizontal,
    showVerticalSidebar,
    device,
    sidebar,
    handleResize,
  }
}
