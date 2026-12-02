/**
 * v-copy 文本复制指令
 *
 * 点击元素即把文本写入剪贴板，默认用 Message.success 提示，可用 success 回调接管。
 *
 *   <Button v-copy="'要复制的文本'">复制</Button>
 *   <Button v-copy="{ text: row.code, successText: '编号已复制' }">复制编号</Button>
 *   <Button v-copy="{ text, success: () => count++ }">静默复制</Button>
 *   <span v-copy>这段文字复制的就是它自己</span>   ← 不传值则取元素文本
 *
 * 复制实现见 @/utils/clipboard：Clipboard API 优先，非安全上下文降级 execCommand。
 */
import type { Directive, DirectiveBinding } from 'vue'
import { Message } from 'view-ui-plus'
import { copyText } from '@/utils/clipboard'

/** 对象形态配置 */
export interface CopyOptions {
  /** 要复制的文本；不传则取元素文本 */
  text?: string | number
  /** 成功提示文案，默认「复制成功」 */
  successText?: string
  /** 失败提示文案，默认「复制失败，请手动选择文本」 */
  errorText?: string
  /** 自定义成功回调，传了就不再弹默认提示 */
  success?: (text: string) => void
  /** 自定义失败回调，传了就不再弹默认提示 */
  error?: (error: unknown) => void
}

/** 指令绑定值：字符串 / 数字 / 配置对象 / 不传 */
export type CopyBinding = string | number | CopyOptions | undefined

/** 元素 → 运行期状态（binding 每次渲染都是新对象，需持续同步） */
interface CopyState {
  value: CopyBinding
  detach(): void
}

/** 元素 → 状态表 */
const states = new WeakMap<HTMLElement, CopyState>()

/** 元素文本兜底：去首尾空白并把连续换行压成一个 */
function textOf(el: HTMLElement): string {
  return (el.textContent ?? '').replace(/\s*\n\s*/g, '\n').trim()
}

function isOptions(value: CopyBinding): value is CopyOptions {
  return typeof value === 'object' && value !== null
}

/** 从绑定值取出待复制文本；空文本返回空串 */
function resolveText(value: CopyBinding, el: HTMLElement): string {
  if (isOptions(value) && value.text !== undefined) return String(value.text)
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  return textOf(el)
}

/** 执行复制并给反馈 */
async function runCopy(el: HTMLElement, value: CopyBinding): Promise<void> {
  const options = isOptions(value) ? value : undefined
  const text = resolveText(value, el)

  try {
    await copyText(text)
    if (options?.success) options.success(text)
    else Message.success(options?.successText ?? '复制成功')
  } catch (error) {
    if (options?.error) options.error(error)
    else Message.error(options?.errorText ?? '复制失败，请手动选择文本')
  }
}

export const copyDirective: Directive<HTMLElement, CopyBinding> = {
  mounted(el: HTMLElement, binding: DirectiveBinding<CopyBinding>) {
    const state: CopyState = {
      value: binding.value,
      detach: () => undefined,
    }
    const listener = (): void => {
      void runCopy(el, state.value)
    }
    el.addEventListener('click', listener)
    state.detach = () => el.removeEventListener('click', listener)
    states.set(el, state)
  },
  updated(el: HTMLElement, binding: DirectiveBinding<CopyBinding>) {
    const state = states.get(el)
    if (state) state.value = binding.value
  },
  unmounted(el: HTMLElement) {
    states.get(el)?.detach()
    states.delete(el)
  },
}
