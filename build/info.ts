import type { Plugin } from 'vite'

export interface BuildInfoOptions {
  mode: string
  isProd: boolean
}

/** 插件 6：构建信息 + 生产特性开关（抑制 Vue 开发期告警） */
export function createBuildInfoPlugin({ mode, isProd }: BuildInfoOptions): Plugin {
  return {
    name: 'z-build-info',
    config() {
      return {
        define: {
          __APP_MODE__: JSON.stringify(mode),
          __VUE_OPTIONS_API__: JSON.stringify(true),
          __VUE_PROD_DEVTOOLS__: JSON.stringify(false),
          __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: JSON.stringify(false),
        },
      }
    },
    buildStart() {
      console.log(
        `\n  z-admin 构建启动 | mode=${mode} | ${isProd ? 'production' : 'development'}\n`,
      )
    },
    closeBundle() {
      if (isProd) console.log('\n  z-admin 构建完成\n')
    },
  }
}
