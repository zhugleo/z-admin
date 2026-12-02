import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import type { Plugin } from 'vite'
import { createCdnPlugin } from './cdn'
import { createCompressionPlugin } from './compress'
import { createBuildInfoPlugin } from './info'
import { createOnDemandComponentsPlugin } from './onDemandComponents'
import { toBool } from './utils'

export interface PluginEnv {
  VITE_CDN?: string
  VITE_COMPRESSION?: string
  VITE_ENV_NAME?: string
  [key: string]: string | undefined
}

export interface PluginOptions {
  env: PluginEnv
  isProd: boolean
  mode: string
}

/**
 * 插件 3：Mock 服务（开发期骨架）。
 * 预留接入点，默认不拦截任何请求；数据层同事可在此挂载 mock 路由。
 */
function createMockPlugin(enabled: boolean): Plugin {
  if (!enabled) return { name: 'z-mock-disabled' }
  return {
    name: 'z-mock',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((_req, _res, next) => {
        next()
      })
    },
  }
}

/** 插件 4：打包分析，构建后输出体积最大的若干 chunk */
function createBundleAnalyzePlugin(enabled: boolean): Plugin {
  if (!enabled) return { name: 'z-analyze-disabled' }
  return {
    name: 'z-bundle-analyze',
    apply: 'build',
    generateBundle(_options, bundle) {
      const rows = Object.values(bundle)
        .filter(item => item.type === 'chunk')
        .map(item => ({
          name: item.fileName,
          size: `${(('code' in item ? item.code.length : 0) / 1024).toFixed(2)} KB`,
        }))
        .sort((a, b) => parseFloat(b.size) - parseFloat(a.size))
      console.table(rows.slice(0, 15))
    },
  }
}

/** 插件 5：生产环境移除 console/debugger，借助 esbuild.drop 安全可靠 */
function createConsoleStripPlugin(enabled: boolean): Plugin {
  if (!enabled) return { name: 'z-console-strip-disabled' }
  return {
    name: 'z-console-strip',
    apply: 'build',
    config() {
      return { esbuild: { drop: ['console', 'debugger'] satisfies Array<'console' | 'debugger'> } }
    },
  }
}

/**
 * 组装插件集合：核心插件（vue / jsx / tailwind）+ 7 个工程化插件。
 * 7 个插件依次为：按需组件、CDN、压缩、Mock、打包分析、console 移除、构建信息。
 */
export function getPlugins({ env, isProd, mode }: PluginOptions): Plugin[] {
  const cdnEnabled = toBool(env.VITE_CDN) && isProd
  const compression = env.VITE_COMPRESSION ?? 'none'

  return [
    createBuildInfoPlugin({ mode, isProd }),
    vue(),
    vueJsx(),
    createOnDemandComponentsPlugin(),
    ...tailwindcss(),
    createConsoleStripPlugin(isProd),
    createMockPlugin(mode === 'development'),
    createCdnPlugin({ enabled: cdnEnabled }),
    createCompressionPlugin({
      enabled: isProd && compression !== 'none',
      algorithm: compression,
    }),
    createBundleAnalyzePlugin(isProd),
  ]
}
