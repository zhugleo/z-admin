/**
 * 剪贴板降级路径的补充分支：
 * 复制前存在用户选区时要在结束后还原，execCommand 抛错时视为复制失败。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { copyText } from '@/utils/clipboard'

function stubClipboard(value?: { writeText: (text: string) => Promise<void> }): void {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value })
}

function stubExecCommand(impl?: (command: string) => boolean): void {
  Object.defineProperty(document, 'execCommand', { configurable: true, value: impl })
}

describe('copyText / 降级补充', () => {
  beforeEach(() => {
    stubClipboard(undefined)
    stubExecCommand(() => true)
  })

  afterEach(() => {
    stubClipboard(undefined)
    stubExecCommand(undefined)
    vi.restoreAllMocks()
  })

  it('存在原有选区时复制后还原选区', async () => {
    const range = document.createRange()
    const addRange = vi.fn()
    const removeAllRanges = vi.fn()
    vi.spyOn(document, 'getSelection').mockReturnValue({
      rangeCount: 1,
      getRangeAt: () => range,
      removeAllRanges,
      addRange,
    } as unknown as Selection)

    await copyText('还原选区')

    expect(removeAllRanges).toHaveBeenCalled()
    expect(addRange).toHaveBeenCalledWith(range)
  })

  it('没有选区时不做还原动作', async () => {
    const addRange = vi.fn()
    vi.spyOn(document, 'getSelection').mockReturnValue(null)

    await copyText('无选区')

    expect(addRange).not.toHaveBeenCalled()
  })

  it('execCommand 抛错时抛出环境不支持', async () => {
    stubExecCommand(() => {
      throw new Error('boom')
    })

    await expect(copyText('boom')).rejects.toThrow('当前环境不支持复制')
  })
})
