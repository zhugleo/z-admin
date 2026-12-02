/**
 * 从 view-ui-plus 的 LESS 源码生成按需样式。
 *
 * 产物提交到 src/style/vendor/viewuiplus/，运行时由 build/onDemandComponents.ts
 * 按组件标签注入 import。生成物不参与日常编辑；升级 UI 库后重跑：
 *
 *   pnpm styles:viewuiplus
 */
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import less from 'less'

const require = createRequire(import.meta.url)
const packageRoot = dirname(require.resolve('view-ui-plus/package.json'))
const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)))
const stylesDir = join(packageRoot, 'src/styles')
const componentsDir = join(stylesDir, 'components')
const outDir = join(projectRoot, 'src/style/vendor/viewuiplus')
const componentOutDir = join(outDir, 'components')
const fontOutDir = join(outDir, 'fonts')

const custom = join(stylesDir, 'custom.less')
const mixins = join(stylesDir, 'mixins/index.less')
const base = join(stylesDir, 'base.less')
const common = join(stylesDir, 'common/index.less')
const animation = join(stylesDir, 'animation/index.less')

/** 去掉多格式字体声明，只保留 woff2，避免生成物引用不存在的 ttf/svg */
function normalizeFonts(css) {
  return css.replace(
    /src:\s*url\([^;]*?ionicons\.(?:woff2|woff|ttf|svg)[^;]*?\);/g,
    'src: url("./fonts/ionicons.woff2") format("woff2");',
  )
}

async function compile(entry, target, references = []) {
  const source = [
    `@import (reference) "${custom}";`,
    `@import (reference) "${mixins}";`,
    ...references.map(file => `@import (reference) "${file}";`),
    `@import "${entry}";`,
  ].join('\n')
  const result = await less.render(source, {
    filename: join(stylesDir, '_z-admin-entry.less'),
    javascriptEnabled: true,
  })
  writeFileSync(target, normalizeFonts(result.css))
}

mkdirSync(componentOutDir, { recursive: true })
mkdirSync(fontOutDir, { recursive: true })

const componentFiles = readdirSync(componentsDir)
  .filter(file => file.endsWith('.less') && file !== 'index.less')
  .sort()

const componentPaths = componentFiles.map(file => join(componentsDir, file))
for (const file of componentFiles) {
  await compile(
    join(componentsDir, file),
    join(componentOutDir, file.replace(/\.less$/, '.css')),
    [base, common, animation, ...componentPaths.filter(path => path !== join(componentsDir, file))],
  )
}

// 全局底座：变量与 mixin 不产出规则，base/common 提供工具类、图标字体和动画。
const baseSource = [`@import "${base}";`, `@import "${common}";`, `@import "${animation}";`].join(
  '\n',
)
const baseResult = await less.render(
  [`@import "${custom}";`, `@import "${mixins}";`, baseSource].join('\n'),
  { filename: join(stylesDir, '_z-admin-entry.less'), javascriptEnabled: true },
)
writeFileSync(join(outDir, 'base.css'), normalizeFonts(baseResult.css))

copyFileSync(
  join(packageRoot, 'dist/styles/fonts/ionicons.woff2'),
  join(fontOutDir, 'ionicons.woff2'),
)

console.log(
  `generated ${componentFiles.length} component stylesheets + base.css in src/style/vendor/viewuiplus`,
)
