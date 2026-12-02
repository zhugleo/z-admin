/**
 * 剪贴板工具
 *
 * 优先用异步 Clipboard API；不可用（非安全上下文、旧浏览器、权限被拒）时
 * 降级到隐藏 textarea + execCommand('copy')，保证内网 http 环境也能复制。
 * 纯函数模块，不依赖任何 UI 库。
 */

/** 复制文本到剪贴板；失败时抛出错误，由调用方决定怎么提示 */
export async function copyText(text: string): Promise<void> {
  if (!text) throw new Error('复制内容为空')

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return
    } catch {
      // 权限被拒或非安全上下文，继续走降级方案
    }
  }

  if (!fallbackCopy(text)) throw new Error('当前环境不支持复制')
}

/** 降级方案：临时 textarea + execCommand，返回是否成功 */
function fallbackCopy(text: string): boolean {
  if (typeof document === 'undefined' || typeof document.execCommand !== 'function') return false

  const textarea = document.createElement('textarea')
  textarea.value = text
  // 不可见但仍可选中：仅移出视口，避免炫光与滚动跳动
  textarea.setAttribute('readonly', 'true')
  textarea.style.position = 'fixed'
  textarea.style.top = '0'
  textarea.style.left = '-9999px'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)

  const selection = document.getSelection()
  const previous = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null

  try {
    textarea.select()
    textarea.setSelectionRange(0, text.length)
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    textarea.remove()
    // 还原用户原有选区，避免复制动作打断编辑
    if (previous && selection) {
      selection.removeAllRanges()
      selection.addRange(previous)
    }
  }
}
