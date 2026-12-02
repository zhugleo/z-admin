import type { Plugin } from 'vite'

/** 单个可被 CDN 接管的依赖描述 */
export interface CdnModule {
  /** 与源码 import 的裸模块名一致 */
  name: string
  /** 浏览器全局变量名（供 rollup output.globals 使用） */
  var: string
  js?: string
  css?: string
}

/**
 * UI 库 CDN 映射：element-plus 已按团队决策替换为 view-ui-plus。
 *
 * 注意：CDN 默认关闭（VITE_CDN=false），所有依赖走本地打包兜底。
 * 只有显式开启 VITE_CDN=true 时才会注入外链并 external；
 * 若 CDN 不可达，关闭该开关即可无缝回退到本地 bundle。
 */
export const cdnModules: CdnModule[] = [
  {
    name: 'vue',
    var: 'Vue',
    js: 'https://unpkg.com/vue@3.5.13/dist/vue.global.prod.js',
  },
  {
    name: 'vue-router',
    var: 'VueRouter',
    js: 'https://unpkg.com/vue-router@4.5.0/dist/vue-router.global.prod.js',
  },
  {
    name: 'pinia',
    var: 'Pinia',
    js: 'https://unpkg.com/pinia@3.0.3/dist/pinia.iife.prod.js',
  },
  {
    name: 'view-ui-plus',
    var: 'ViewUIPlus',
    js: 'https://unpkg.com/view-ui-plus@1.3.24/dist/viewuiplus.min.js',
    css: 'https://unpkg.com/view-ui-plus@1.3.24/dist/styles/viewuiplus.css',
  },
]

export interface CdnPluginOptions {
  enabled: boolean
}

/** 插件 1：CDN 替换。关闭时为 no-op，依赖全部本地打包（兜底） */
export function createCdnPlugin({ enabled }: CdnPluginOptions): Plugin {
  if (!enabled) return { name: 'z-cdn-disabled' }

  const modules = cdnModules.filter(item => item.js || item.css)
  const globals: Record<string, string> = Object.fromEntries(
    modules.map(item => [item.name, item.var] as const),
  )

  return {
    name: 'z-cdn',
    transformIndexHtml(html) {
      const tags = modules
        .map(item => {
          const css = item.css ? `<link rel="stylesheet" href="${item.css}" />` : ''
          const js = item.js ? `<script src="${item.js}" crossorigin></script>` : ''
          return [css, js].filter(Boolean).join('\n    ')
        })
        .join('\n    ')
      return html.replace('<!-- CDN_INJECT -->', tags)
    },
    config() {
      return {
        build: {
          rollupOptions: {
            external: modules.map(item => item.name),
            output: { globals },
          },
        },
      }
    },
  }
}
