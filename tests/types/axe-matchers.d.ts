import type { AxeResults } from 'axe-core'

/** 为 Vitest 注册 toHaveNoViolations 匹配器的类型（实现在 tests/utils/axe.ts，setup.ts 中注册） */
declare module 'vitest' {
  interface Assertion<T = unknown> {
    /** 断言 axe 检查结果不含任何可访问性违规 */
    toHaveNoViolations(): T
  }
  interface AsymmetricMatchersContaining {
    /** 断言 axe 检查结果不含任何可访问性违规 */
    toHaveNoViolations(): unknown
  }
}

export type { AxeResults }
