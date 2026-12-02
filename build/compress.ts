import zlib from 'node:zlib'
import type { Plugin } from 'vite'

export interface CompressionOptions {
  enabled: boolean
  /** none | gzip | brotli | both */
  algorithm?: string
}

/** 插件 2：构建产物压缩，按配置生成 .gz / .br 副本（零额外依赖） */
export function createCompressionPlugin({
  enabled,
  algorithm = 'gzip',
}: CompressionOptions): Plugin {
  if (!enabled) return { name: 'z-compression-disabled' }

  const useGzip = ['gzip', 'both', 'all'].includes(algorithm)
  const useBrotli = ['brotli', 'both', 'all'].includes(algorithm)
  const pattern = /\.(js|css|html|json|svg|woff2?|ttf)$/i

  return {
    name: 'z-compression',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      for (const [fileName, item] of Object.entries(bundle)) {
        if (item.type !== 'asset' || !pattern.test(fileName)) continue
        const source = Buffer.from(item.source)
        if (useGzip) {
          this.emitFile({
            type: 'asset',
            fileName: `${fileName}.gz`,
            source: zlib.gzipSync(source, { level: 9 }),
          })
        }
        if (useBrotli) {
          this.emitFile({
            type: 'asset',
            fileName: `${fileName}.br`,
            source: zlib.brotliCompressSync(source),
          })
        }
      }
    },
  }
}
