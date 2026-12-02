import type { AxeResults } from 'axe-core'
import { axe } from 'vitest-axe'

/**
 * 组件级 axe 扫描：孤立组件片段没有页面 landmark，
 * 关闭仅适用于完整页面的 region 规则（axe 官方对片段扫描的建议）。
 */
export async function axeComponent(element: HTMLElement): Promise<AxeResults> {
  return axe(element, {
    rules: { region: { enabled: false } },
  })
}

/**
 * 可访问性匹配器：断言 axe 检查结果不含违规项。
 * vitest-axe 包的 extend-expect 入口为空文件（包缺陷），故自建极简实现；
 * axe 扫描函数经 `import { axe } from 'vitest-axe'` 获取（内部复用 axe-core）。
 */
export function toHaveNoViolations(results: AxeResults): {
  pass: boolean
  message: () => string
} {
  if (!results || typeof results.violations === 'undefined') {
    throw new Error('传入的不是 axe 检查结果对象（缺少 violations 字段）')
  }
  const violations = results.violations
  const pass = violations.length === 0
  return {
    pass,
    message: (): string =>
      pass
        ? '预期存在可访问性违规，但实际结果为空'
        : `发现 ${violations.length} 类可访问性违规：\n` +
          violations
            .map(v => `- [${v.impact ?? '?'}] ${v.id}: ${v.help}（${v.nodes.length} 处节点）`)
            .join('\n'),
  }
}
