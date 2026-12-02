/**
 * ReDialog：组件式 + 命令式两用对话框（base 层，view-ui-plus 合法依赖）。
 *
 * - 组件式：<ReDialog v-model="visible" title="提示" @ok @cancel />
 * - 命令式：const { close } = openDialog({ title, content, onOk, onCancel })
 */
import { createVNode, isVNode, render } from 'vue'
import { withInstall } from '@/components/shared/withInstall'
import ReDialog from './src/re-dialog.vue'
import type { ReDialogHandle, ReDialogOptions } from './src/types'

/** 组件式出口（withInstall 支持 app.use 注册） */
export const ReDialogComponent = withInstall(ReDialog, 'ReDialog')
export default ReDialogComponent

export type { ReDialogProps, ReDialogOptions, ReDialogHandle } from './src/types'

/**
 * 命令式打开对话框。
 * onOk 返回 false / Promise<false> 时阻止关闭；onCancel 与右上角关闭均直接销毁。
 */
export function openDialog(options: ReDialogOptions): ReDialogHandle {
  const container = document.createElement('div')
  document.body.appendChild(container)
  let destroyed = false

  function destroy(): void {
    if (destroyed) return
    destroyed = true
    render(null, container)
    container.remove()
  }

  const contentNode = isVNode(options.content) ? options.content : null
  const { content: _content, onOk, ...rest } = options

  const vnode = createVNode(
    ReDialog,
    {
      ...rest,
      modelValue: true,
      'onUpdate:modelValue': (value: boolean) => {
        if (!value) destroy()
      },
      onOk: async () => {
        const result = onOk?.()
        if (result instanceof Promise) {
          const confirmed = await result
          if (confirmed === false) return
          destroy()
          return
        }
        if (result === false) return
        destroy()
      },
      onCancel: () => {
        options.onCancel?.()
        destroy()
      },
    },
    contentNode ? { default: () => contentNode } : undefined,
  )

  render(vnode, container)
  return { close: destroy }
}
