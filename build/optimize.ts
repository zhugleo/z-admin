/** 依赖预构建与产物拆包策略（供 vite.config.ts 直接消费，结构兼容 Vite 配置） */
export const buildOptimize = {
  optimizeDeps: {
    // view-ui-plus 不再整体预构建（包入口是 UMD，会抵消按需摇树）；
    // 其源码单组件入口经 onDemandComponents 插件解析后，依赖由 Vite 扫描器按需预构建。
    include: ['vue', 'vue-router', 'pinia', 'axios', '@vueuse/core'],
  },
  rollupOptions: {
    output: {
      chunkFileNames: 'static/js/[name]-[hash].js',
      entryFileNames: 'static/js/[name]-[hash].js',
      assetFileNames: 'static/[ext]/[name]-[hash].[ext]',
      /** 手写分包：UI 库 / 框架内核 / 工具库分离，避免单 chunk 过大 */
      manualChunks(id: string): string | undefined {
        if (!id.includes('node_modules')) return undefined
        if (id.includes('view-ui-plus')) return 'view-ui-plus'
        if (id.includes('/vue/') || id.includes('/vue-router/') || id.includes('/pinia/')) {
          return 'vue-vendor'
        }
        if (id.includes('/@vueuse/')) return 'vueuse'
        if (id.includes('/axios/') || id.includes('/qs/') || id.includes('/dayjs/')) {
          return 'request-vendor'
        }
        return 'vendor'
      },
    },
  },
}
