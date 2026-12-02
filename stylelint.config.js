export default {
  extends: ['stylelint-config-standard'],
  customSyntax: 'postcss-html',
  ignoreFiles: ['dist/**', 'node_modules/**', 'src/style/vendor/**'],
  rules: {
    'no-empty-source': null,
    'at-rule-no-unknown': [
      true,
      {
        ignoreAtRules: [
          'tailwind',
          'apply',
          'variants',
          'responsive',
          'screen',
          'theme',
          'source',
          'utility',
          'custom-variant',
          'layer',
        ],
      },
    ],
    'selector-pseudo-class-no-unknown': [
      true,
      { ignorePseudoClasses: ['deep', 'global', 'slotted'] },
    ],
    // 兼容中后台普遍采用的 BEM 命名（block / block__element / block--modifier）
    'selector-class-pattern':
      '^[a-z][a-z0-9]*(?:-[a-z0-9]+)*(?:__[a-z][a-z0-9]*(?:-[a-z0-9]+)*)?(?:--[a-z][a-z0-9]*(?:-[a-z0-9]+)*)?$',
    // 允许规则之间不强制空行，降低布局样式噪音
    'rule-empty-line-before': null,
    // 以下为纯风格偏好规则，与代码正确性/分层规范无关：
    // 团队代码库存量使用 rgba(0,0,0,0.65) 旧记法与单行多声明写法，统一放宽以减少无意义噪音。
    'declaration-block-single-line-max-declarations': null,
    'color-function-notation': null,
    'alpha-value-notation': null,
    'declaration-block-no-redundant-longhand-properties': null,
  },
}
