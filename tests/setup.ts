import { afterEach, expect } from 'vitest'
import { enableAutoUnmount } from '@vue/test-utils'
import { toHaveNoViolations } from './utils/axe'

/** 注册可访问性匹配器：expect(results).toHaveNoViolations() */
expect.extend({ toHaveNoViolations })

/**
 * 每个用例结束后自动卸载已挂载的组件并清理 DOM，
 * 防止用例之间 DOM 残留互相污染。
 */
enableAutoUnmount(afterEach)

/** jsdom 未实现 matchMedia，view-ui-plus 的响应式/弹窗组件依赖此 API */
if (!window.matchMedia) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string): MediaQueryList => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }),
  })
}

/** jsdom 未实现 ResizeObserver，表格/弹层组件用于监听尺寸变化 */
if (!globalThis.ResizeObserver) {
  class ResizeObserverStub implements ResizeObserver {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  }
  globalThis.ResizeObserver = ResizeObserverStub
}

/** jsdom 未实现 IntersectionObserver，懒加载/虚拟列表组件依赖此 API */
if (!globalThis.IntersectionObserver) {
  class IntersectionObserverStub implements IntersectionObserver {
    readonly root = null
    readonly rootMargin = ''
    readonly thresholds = []
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
    takeRecords(): IntersectionObserverEntry[] {
      return []
    }
  }
  globalThis.IntersectionObserver = IntersectionObserverStub
}

/** jsdom 的 scrollTo 未实现，表格回到顶部等交互会调用 */
if (!Element.prototype.scrollTo) {
  Element.prototype.scrollTo = (): void => {}
}
