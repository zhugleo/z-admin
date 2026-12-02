/**
 * 组件按需加载插件。
 *
 * 职责：
 * 1. 把 `view-ui-plus` 的具名导入改到库的源码单组件入口（ESM，可被 Rollup 摇树），
 *    不再走包入口的 UMD 大包；
 * 2. 扫描 SFC 模板里用到的组件标签，按组件名注入 import。
 *    `<script setup>` 中的 import 对模板自动可见，因此不再需要 app.use 全量注册。
 *
 * 样式策略：view-ui-plus 的整包 CSS 仍由全局样式入口引入（见 src/main.ts）。
 * 本插件只解决 JS 按需与摇树；CSS 的按需拆分可作为后续独立改造。
 */
import { createRequire } from 'node:module'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { existsSync, readFileSync } from 'node:fs'
import type { Plugin } from 'vite'

const require = createRequire(import.meta.url)
const VIEW_UI_PACKAGE = 'view-ui-plus'
const VIEW_UI_ROOT = dirname(require.resolve('view-ui-plus/package.json'))
const VIRTUAL_ID = '\0virtual:z-view-ui-plus'
/**
 * 库源码硬编码了 popper.js 的 UMD 路径；浏览器直连 ESM 源码时该 UMD 没有 default 导出，
 * 开发态会直接白屏。统一换成同版本的 ESM 构建（生产构建由 Rollup 处理 UMD，但统一更稳）。
 */
const POPPER_ESM = require.resolve('popper.js/dist/esm/popper.js', { paths: [VIEW_UI_ROOT] })

/**
 * 库源码通过 default import 使用一批 CJS 依赖。开发态若直连源码，浏览器拿不到
 * CJS 的 default 导出；这里把它们显式加入预构建，并用 UI 库自身的解析上下文做别名。
 */
const CJS_DEPS = [
  'async-validator',
  'dayjs',
  'countup.js',
  'deepmerge',
  'element-resize-detector',
  'js-calendar',
  'lodash.chunk',
  'lodash.throttle',
  'numeral',
  'select',
  'tinycolor2',
]

/** 库组件名 → 源码目录名（从库自己的导出清单读取，避免手工维护 100+ 项） */
function readViewUiComponents(): Map<string, string> {
  const source = readFileSync(join(VIEW_UI_ROOT, 'src/components/index.js'), 'utf8')
  const map = new Map<string, string>()
  for (const match of source.matchAll(/export \{ default as (\w+) \} from '\.\/([^']+)'/g)) {
    map.set(match[1], match[2])
  }
  return map
}

/** 业务组件名 → 模块路径（index.ts 默认导出即 withInstall 后的组件） */
const BUSINESS_COMPONENTS: Record<string, string> = {
  ReAuth: '@/components/ReAuth',
  RePerms: '@/components/RePerms',
  ReTableToolbar: '@/components/ReTableToolbar',
  ProTable: '@/components/ProTable',
  ProForm: '@/components/ProForm',
  DetailPage: '@/components/DetailPage',
  Upload: '@/components/Upload',
  DictSelect: '@/components/DictSelect',
  ReAvatar: '@/components/ReAvatar',
  SystemLogo: '@/components/SystemLogo',
  ReIcon: '@/components/ReIcon',
  ReCol: '@/components/ReCol',
  QrCode: '@/components/QrCode',
  Barcode: '@/components/Barcode',
  RichEditor: '@/components/RichEditor',
  ReDialog: '@/components/ReDialog',
  ReSegmented: '@/components/ReSegmented',
  ReText: '@/components/ReText',
}

/** kebab-case / PascalCase 统一成 PascalCase 组件名 */
function toPascalCase(tag: string): string {
  return tag
    .split('-')
    .filter(Boolean)
    .map(part => part[0].toUpperCase() + part.slice(1))
    .join('')
}

/** script 中已有同名绑定（import 或声明）时不要重复注入 */
function hasBinding(script: string, name: string): boolean {
  const importRe = new RegExp(
    `\\bimport\\s+(?:type\\s+)?[\\s\\S]*?\\b${name}\\b[\\s\\S]*?\\bfrom\\s+['"]`,
  )
  const declarationRe = new RegExp(`\\b(?:const|let|var|function|class)\\s+${name}\\b`)
  return importRe.test(script) || declarationRe.test(script)
}

export function createOnDemandComponentsPlugin(): Plugin {
  const viewUiComponents = readViewUiComponents()

  /** 组件名 → import 来源；业务组件优先，解决 Upload 同名时的默认语义 */
  const componentSources = new Map<string, string>()
  /** 组件名 → 按需 CSS（由 pnpm styles:viewuiplus 生成，缺失时跳过） */
  const componentStyles = new Map<string, string>()
  const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const styleRoot = join(projectRoot, 'src/style/vendor/viewuiplus/components')

  for (const [name, dir] of viewUiComponents) {
    componentSources.set(name, `${VIEW_UI_PACKAGE}/src/components/${dir}/index.js`)
    if (existsSync(join(styleRoot, `${dir}.css`))) {
      componentStyles.set(name, `@/style/vendor/viewuiplus/components/${dir}.css`)
    }
  }
  for (const [name, source] of Object.entries(BUSINESS_COMPONENTS)) {
    componentSources.set(name, source)
  }

  /** 虚拟模块：让源码里所有 `from 'view-ui-plus'` 都落到可摇树的单组件入口 */
  const virtualExports = [...viewUiComponents]
    .map(
      ([name, dir]) =>
        `export { default as ${name} } from ${JSON.stringify(
          join(VIEW_UI_ROOT, 'src/components', dir, 'index.js'),
        )}`,
    )
    .join('\n')

  return {
    name: 'z-on-demand-components',
    enforce: 'pre',

    config() {
      return {
        resolve: {
          alias: CJS_DEPS.map(name => ({
            find: name,
            replacement: require.resolve(name, { paths: [VIEW_UI_ROOT] }),
          })),
        },
        optimizeDeps: {
          // 预构建所有单组件入口：否则页面按路由加载时才触发 Vite 增量优化，
          // 沙箱环境下会卡在清理 deps_temp 目录，也会造成开发期反复刷新。
          include: [
            ...CJS_DEPS,
            ...[...viewUiComponents.values()].map(
              dir => `view-ui-plus/src/components/${dir}/index.js`,
            ),
          ],
        },
      }
    },

    resolveId(source, importer) {
      if (source === VIRTUAL_ID) return VIRTUAL_ID
      if (source === VIEW_UI_PACKAGE) return VIRTUAL_ID
      if (source === 'popper.js/dist/umd/popper.js' || source === 'popper.js') return POPPER_ESM
      // 库源码里有 `import CalendarMonth from './month'` 这类省略扩展名的 Vue 引用，
      // Vite 默认扩展名列表不含 .vue（仅插件内追加），依赖包内解析会漏掉，这里补齐。
      if (importer?.includes('/view-ui-plus/src/') && source.startsWith('.') && !extname(source)) {
        const vuePath = resolve(dirname(importer), `${source}.vue`)
        if (existsSync(vuePath)) return vuePath
      }
      return null
    },

    load(id) {
      if (id === VIRTUAL_ID) return virtualExports
      return null
    },

    transform(code, id) {
      if (!id.endsWith('.vue') || !id.includes('/src/')) return null
      const scriptOpen = /<script\s+setup[^>]*>/.exec(code)
      if (!scriptOpen) return null
      const scriptEnd = code.indexOf('</script>', scriptOpen.index)
      const script = code.slice(scriptOpen.index, scriptEnd < 0 ? code.length : scriptEnd)

      const used = new Set<string>()
      for (const match of code.matchAll(/<\s*([A-Za-z][\w-]*)(?=[\s/>])/g)) {
        const name = toPascalCase(match[1])
        if (componentSources.has(name) && !hasBinding(script, name)) used.add(name)
      }

      // 脚本里显式从 view-ui-plus 引入的组件也要带样式（ProForm 的动态控件走这一路）
      const explicitStyles = new Set<string>()
      for (const match of script.matchAll(/import\s*\{([^}]*)\}\s*from\s*'view-ui-plus'/g)) {
        for (const spec of match[1].split(',')) {
          const name = spec
            .trim()
            .replace(/^type\s+/, '')
            .split(/\s+as\s+/)[0]
            .trim()
          if (componentStyles.has(name) && !used.has(name)) explicitStyles.add(name)
        }
      }
      if (!used.size && !explicitStyles.size) return null

      const imports = [
        ...[...used].map(name => {
          const source = componentSources.get(name)
          const style = componentStyles.get(name)
          return style
            ? `import ${name} from '${source}'\nimport '${style}'`
            : `import ${name} from '${source}'`
        }),
        ...[...explicitStyles].map(name => `import '${componentStyles.get(name)}'`),
      ].join('\n')
      const injected = `${scriptOpen[0]}\n// 组件按需注入：由 build/onDemandComponents.ts 生成\n${imports}`
      return {
        code: code.replace(scriptOpen[0], injected),
        map: null,
      }
    },
  }
}
