import js from '@eslint/js'
import eslintConfigPrettier from 'eslint-config-prettier'
import pluginVue from 'eslint-plugin-vue'
import globals from 'globals'
import tseslint from 'typescript-eslint'

// 分层禁用 pattern（ADR 0004 / layer-rules.md）
const BASE_FORBIDDEN = [
  '@/store/*',
  '@/router/*',
  '@/api/*',
  '@/directives/*',
  '@/views/*',
  '@/layout/*',
]
const VIEWS_FORBIDDEN = ['@/views/*', '@/layout/*']
const UI_LIB_FORBIDDEN = ['view-ui-plus', 'view-ui-plus/*', 'element-plus', 'element-plus/*']
const ELEMENT_FORBIDDEN = ['element-plus', 'element-plus/*']

// 注意：flat config 中后匹配的 config 会「覆盖」同名 rule 而非叠加 patterns，
// 因此下面四条规则按层次互斥划分 files，每条自带该层所需的全部 pattern，避免相互覆盖。
const restrict = (group, message) => ({
  'no-restricted-imports': ['error', { patterns: [{ group, message }] }],
})

export default tseslint.config(
  {
    ignores: [
      'node_modules/**',
      'dist/**',
      'coverage/**',
      'wiki/.vitepress/dist/**',
      'wiki/.vitepress/cache/**',
      'playwright-report/**',
      'test-results/**',
      '.husky/**',
      '*.md',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  {
    files: ['**/*.{ts,tsx,vue}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
      parserOptions: {
        parser: tseslint.parser,
        ecmaFeatures: { jsx: true },
      },
    },
    rules: {
      // TypeScript / Vue SFC 的作用域由编译器负责，关闭核心规则避免宏/自动导入误报；
      // 由 @typescript-eslint/no-redeclare（recommended 已启用）接管重复定义检查
      'no-undef': 'off',
      'no-redeclare': 'off',
      'vue/multi-word-component-names': 'off',
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  // 测试文件里常用 defineComponent 造桩组件，同文件多个组件是刻意为之
  {
    files: ['tests/**/*.{ts,tsx}'],
    rules: {
      'vue/one-component-per-file': 'off',
    },
  },
  // Node 脚本（含 .mjs/.cjs，如 scripts/**）：注入 node globals，避免 no-undef 误报
  {
    files: ['**/*.{js,mjs,cjs}'],
    languageOptions: { globals: { ...globals.node } },
  },
  // base 层（不含 types）：禁 business/views（R1/R3）+ element-plus 零容忍（ADR 0001）
  // 注意：base 的 plugins 需合法 import view-ui-plus，故此处只禁 element-plus，不禁 view-ui-plus
  {
    files: [
      'src/utils/**',
      'src/config/**',
      'src/style/**',
      'src/styles/**',
      'src/plugins/**',
      'src/assets/**',
      'src/components/ReIcon/**',
      'src/components/ReDialog/**',
      'src/components/ReText/**',
      'src/components/ReCol/**',
      'src/components/ReSegmented/**',
    ],
    rules: restrict(
      [...BASE_FORBIDDEN, ...ELEMENT_FORBIDDEN],
      'base 层禁止依赖 business/views（ADR 0004 R1/R3）及 element-plus（ADR 0001）',
    ),
  },
  // 契约层 src/types/** 纯 TS：禁全部 UI 库类型（R4），并保留 R1 禁用与 element-plus 零容忍
  {
    files: ['src/types/**'],
    rules: restrict(
      [...BASE_FORBIDDEN, ...UI_LIB_FORBIDDEN],
      '契约层须保持纯 TS，禁止 UI 库类型与 business/views 依赖（ADR 0001/R1/R4）',
    ),
  },
  // business 层（含 router）：禁静态 import views（R2）+ element-plus 零容忍
  // router 的路径字符串 + import.meta.glob 映射不是 import 语句，不会被误伤
  {
    files: [
      'src/router/**',
      'src/store/**',
      'src/api/**',
      'src/directives/**',
      'src/components/ProTable/**',
      'src/components/ProForm/**',
      'src/components/DetailPage/**',
      'src/components/Upload/**',
      'src/components/DictSelect/**',
      'src/components/ReAuth/**',
      'src/components/RePerms/**',
      'src/components/ReTableToolbar/**',
      'src/components/shared/**',
    ],
    rules: restrict(
      [...VIEWS_FORBIDDEN, ...ELEMENT_FORBIDDEN],
      'business 层禁止静态 import views（ADR 0004 R2）及 element-plus（ADR 0001）',
    ),
  },
  // views 层：element-plus 零容忍（ADR 0001 全局兜底，覆盖其余所有 src 文件）
  {
    files: ['src/views/**', 'src/layout/**'],
    rules: restrict(
      ELEMENT_FORBIDDEN,
      '本项目统一使用 view-ui-plus，禁止引入 element-plus（ADR 0001）',
    ),
  },
  // 图标统一走 ReIcon（docs/design/icon.md）：
  // 1) 模板内禁止直接写 <svg>，否则尺寸/颜色/主题适配会各写各的；
  // 2) 禁止再出现 element-plus 图标写法 ep/*，图标来源统一到 ivu/ 与 local/ 协议。
  {
    files: ['src/**/*.vue'],
    rules: {
      'vue/no-restricted-html-elements': [
        'error',
        {
          element: 'svg',
          message: '图标请使用 ReIcon 组件渲染，禁止内联 svg（见 docs/design/icon.md）',
        },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,vue}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[value=/^ep\\//]',
          message: 'ep/* 图标写法已废弃，请改用 ivu/*（view-ui-plus 图标）或 local/*（内置 SVG）',
        },
      ],
    },
  },
  // ReIcon 自身是唯一允许出现 <svg> 的地方（渲染器实现）
  {
    files: ['src/components/ReIcon/**'],
    rules: {
      'vue/no-restricted-html-elements': 'off',
      'no-restricted-syntax': 'off',
    },
  },
  eslintConfigPrettier,
)
