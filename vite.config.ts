import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv, type ConfigEnv, type UserConfig } from 'vite'
import { buildOptimize } from './build/optimize'
import { getPlugins } from './build/plugins'

export default defineConfig(({ mode, command }: ConfigEnv): UserConfig => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const isProd = command === 'build'

  return {
    base: env.VITE_PUBLIC_PATH || '/',
    plugins: getPlugins({ env, isProd, mode }),
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        '@build': fileURLToPath(new URL('./build', import.meta.url)),
      },
    },
    server: {
      host: true,
      port: Number(env.VITE_PORT ?? 8848),
      strictPort: false,
      open: false,
    },
    preview: {
      host: true,
      port: Number(env.VITE_PORT ?? 8848),
    },
    optimizeDeps: buildOptimize.optimizeDeps,
    build: {
      target: 'es2020',
      outDir: 'dist',
      sourcemap: false,
      chunkSizeWarningLimit: 1500,
      rollupOptions: buildOptimize.rollupOptions,
    },
  }
})
