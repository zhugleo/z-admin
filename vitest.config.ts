import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

const rootDir = dirname(fileURLToPath(import.meta.url))

/** 项目约定的默认别名；tsconfig 尚未生成或解析失败时兜底，保证 demo 用例可运行 */
const FALLBACK_ALIASES: Record<string, string> = {
  '@': resolve(rootDir, 'src'),
  '@build': resolve(rootDir, 'build'),
}

/** 转成数组并按 find 长度降序，避免短前缀 '@' 抢占 '@build' 的匹配 */
function toAliasList(
  aliases: Record<string, string>,
): Array<{ find: string; replacement: string }> {
  return Object.entries(aliases)
    .map(([find, replacement]) => ({ find, replacement }))
    .sort((a, b) => b.find.length - a.find.length)
}

/** 去除 tsconfig.json 中的注释与尾逗号，使其可被 JSON.parse 解析 */
function stripJsonComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1')
    .replace(/,(\s*[}\]])/g, '$1')
}

function readTsconfigPaths(
  file: string,
): { baseUrl: string; paths: Record<string, string[]> } | null {
  if (!existsSync(file)) return null
  try {
    const parsed = JSON.parse(stripJsonComments(readFileSync(file, 'utf-8'))) as {
      compilerOptions?: { baseUrl?: string; paths?: Record<string, string[]> }
    }
    const options = parsed.compilerOptions ?? {}
    if (!options.paths) return null
    return { baseUrl: options.baseUrl ?? '.', paths: options.paths }
  } catch {
    return null
  }
}

/**
 * 复用 tsconfig.json 的 compilerOptions.paths 生成 Vite 别名，
 * 避免在测试配置中重复硬编码，确保与构建时别名一致。
 */
function loadTsconfigAliases(): Array<{ find: string; replacement: string }> {
  const config = readTsconfigPaths(resolve(rootDir, 'tsconfig.json'))
  if (!config) return toAliasList(FALLBACK_ALIASES)

  const aliases: Record<string, string> = {}
  for (const [key, targets] of Object.entries(config.paths)) {
    const target = targets[0]
    if (!target) continue
    const find = key.replace(/\/\*$/, '')
    const replacement = target.replace(/\/\*$/, '')
    aliases[find] = resolve(rootDir, config.baseUrl, replacement)
  }
  // 兜底别名始终保留，防止 tsconfig 删改某项导致测试解析失败
  return toAliasList({ ...FALLBACK_ALIASES, ...aliases })
}

export default defineConfig({
  // 组件测试需要编译 .vue SFC，与构建链保持同一插件
  plugins: [vue()],
  resolve: {
    alias: loadTsconfigAliases(),
  },
  test: {
    // 显式启用 describe/it/expect/vi 等全局 API，测试文件无需逐一 import
    globals: true,
    // 浏览器环境模拟：组件测试、DOM 断言、iview-plus 依赖 window/document
    environment: 'jsdom',
    // 每个测试文件运行前注入 jsdom polyfill 与全局清理逻辑
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.{test,spec}.{ts,tsx}'],
    // E2E 由 Playwright 独立执行，不纳入 Vitest
    exclude: ['tests/e2e/**', 'node_modules/**', 'dist/**'],
    clearMocks: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      reportsDirectory: './coverage',
      include: ['src/**/*.{ts,tsx,vue}'],
      exclude: ['src/**/*.d.ts', 'src/main.ts', 'src/**/types.ts', 'src/**/index.ts'],
      // 覆盖率阈值（vitest 4.1.12 口径，2026-11-27 补测后重设）：
      // v3 → v4 的 @vitest/coverage-v8 会把 include 范围内的「未测试文件」也纳入分母，
      // 之前 v3 只统计被测试加载过的文件，所以早期的 91/91 数字不可直接沿用。
      // 本轮补测覆盖了布局顶栏/侧栏、demo 与业务页面、组件分支与 API 生产路径，
      // 实跑 99.5 / 99.04 / 98.84 / 95.07（lines/statements/functions/branches）。
      // 阈值统一设为 95：四条指标都必须保持在 95% 以上，只拦明显回退。
      // coverage.include 始终统计全 src/**，不得收窄。
      thresholds: {
        lines: 95,
        statements: 95,
        functions: 95,
        branches: 95,
      },
    },
  },
})
