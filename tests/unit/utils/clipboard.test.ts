import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { copyText } from '@/utils/clipboard'

/** 覆盖 navigator.clipboard（jsdom 默认没有） */
function stubClipboard(writeText?: (text: string) => Promise<void>): void {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: writeText ? { writeText } : undefined,
  })
}

/** 覆盖 document.execCommand（jsdom 未实现） */
function stubExecCommand(impl?: (command: string) => boolean): void {
  Object.defineProperty(document, 'execCommand', { configurable: true, value: impl })
}

describe('copyText 剪贴板工具', () => {
  beforeEach(() => {
    stubClipboard(vi.fn(() => Promise.resolve()))
    stubExecCommand(() => true)
  })

  afterEach(() => {
    stubClipboard(undefined)
    stubExecCommand(undefined)
    vi.restoreAllMocks()
  })

  it('Clipboard API 可用时直接写入', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    stubClipboard(writeText)

    await copyText('z-admin')

    expect(writeText).toHaveBeenCalledWith('z-admin')
  })

  it('Clipboard API 抛错时降级到 execCommand', async () => {
    stubClipboard(() => Promise.reject(new Error('denied')))
    const execCommand = vi.fn(() => true)
    stubExecCommand(execCommand)

    await expect(copyText('降级文本')).resolves.toBeUndefined()
    expect(execCommand).toHaveBeenCalledWith('copy')
    // 临时 textarea 必须被清理
    expect(document.querySelectorAll('textarea').length).toBe(0)
  })

  it('两条路径都不可用时抛错', async () => {
    stubClipboard(undefined)
    stubExecCommand(() => false)

    await expect(copyText('无处可去')).rejects.toThrow('当前环境不支持复制')
  })

  it('空文本直接抛错，不碰剪贴板', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    stubClipboard(writeText)

    await expect(copyText('')).rejects.toThrow('复制内容为空')
    expect(writeText).not.toHaveBeenCalled()
  })
})
