/**
 * 静态路由组件解析：import.meta.glob 命中真实文件则懒加载，未命中则用占位组件。
 * 这样组件 A 的 layout / views 落盘后无需改路由定义即可自动切换为真实页面。
 */
import type { Component } from 'vue'
import type { RouteComponent } from 'vue-router'

/** 扫描 layout 外壳（含嵌套组件） */
const layoutModules = import.meta.glob('/src/layout/index.vue')
/** 扫描 views 页面 */
const viewModules = import.meta.glob('/src/views/**/*.{vue,tsx}')

/**
 * 按路径关键字解析组件加载器。
 * @param modules glob 产物
 * @param suffix 路径后缀关键字（如 'welcome/index'）
 */
function resolve(
  modules: Record<string, () => Promise<unknown>>,
  suffix: string,
): RouteComponent | undefined {
  const key = Object.keys(modules).find(path => path.includes(suffix))
  return key ? modules[key] : undefined
}

/** 解析 layout 外壳组件 */
export function resolveLayout(fallback: Component): RouteComponent {
  return resolve(layoutModules, 'layout/index.vue') ?? fallback
}

/** 解析 views 页面组件 */
export function resolveView(suffix: string, fallback: Component): RouteComponent {
  return resolve(viewModules, suffix) ?? fallback
}
