/**
 * v-debounce 防抖指令
 *
 * 高频事件（点击、输入、滚动）只在停止触发后执行一次，默认 click / 300ms。
 *
 *   <Button v-debounce="onSave">保存</Button>
 *   <Button v-debounce:800="onSave">保存</Button>
 *   <Input v-debounce="{ handler: onSearch, event: 'input', wait: 500 }" />
 *   <Button v-debounce="{ handler: onSubmit, immediate: true, wait: 1000 }">提交</Button>
 *
 * immediate: true → 首次触发立即执行，等待窗口内的后续触发全部丢弃。
 */
import { debounce } from '@/utils/fn'
import { createEventDirective } from './event'
import type { EventBinding } from './event'

/** v-debounce 扩展配置 */
export interface DebounceOptions {
  /** 首次触发立即执行（默认 false） */
  immediate?: boolean
}

/** v-debounce 绑定值类型 */
export type DebounceBinding = EventBinding<DebounceOptions>

export const debounceDirective = createEventDirective<DebounceOptions>({
  name: 'debounce',
  defaultWait: 300,
  create: (handler, wait, extra) => debounce(handler, wait, { immediate: extra.immediate }),
})
