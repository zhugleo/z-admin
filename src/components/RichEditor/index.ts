import { withInstall } from '@/components/shared/withInstall'
import RichEditor from './src/rich-editor.vue'

/** RichEditor：基于 wangEditor 5 二次封装的富文本编辑器 */
export const RichEditorComponent = withInstall(RichEditor, 'RichEditor')
export default RichEditorComponent

export type { RichEditorProps, RichEditorInstance, RichEditorMode } from './src/types'
