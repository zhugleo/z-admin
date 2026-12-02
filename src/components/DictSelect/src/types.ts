/**
 * DictSelect 组件私有类型（对外经 index.ts 导出）。
 */
import type { DictItem } from '@/types/components'

/** DictSelect 值类型：单选为 string | number，多选为数组 */
export type DictSelectValue = string | number | Array<string | number>

/** DictSelect Props 契约 */
export interface DictSelectProps {
  /** 选中值，支持 v-model */
  modelValue?: DictSelectValue
  /** 字典编码（dictType），配置后自动从字典缓存取数 */
  dictCode?: string
  /** 本地静态选项（无 dictCode 场景），配置后忽略 dictCode 取数 */
  localOptions?: DictItem[]
  /** 自定义远程加载器（默认注入 data 层 getDictWithCache 走版本号缓存） */
  fetcher?: (dictCode: string) => Promise<DictItem[]>
  /** 远程搜索方法：传入后开启 remote 模式，keyword 过滤由该方法负责 */
  remoteMethod?: (keyword: string) => Promise<DictItem[]>
  /** 多选 */
  multiple?: boolean
  /** 可清空，默认 true */
  clearable?: boolean
  /** 可搜索（本地过滤），默认 true */
  filterable?: boolean
  /** 占位文本 */
  placeholder?: string
  /** 尺寸，可选 large / default / small */
  size?: 'large' | 'default' | 'small'
  /** 是否禁用 */
  disabled?: boolean
  /** 是否将弹层放置于 body（默认 true，避免被表格/弹窗裁剪） */
  transfer?: boolean
}

/** DictSelect 暴露给父组件的命令式 API */
export interface DictSelectInstance {
  /** 重新加载字典（绕过组件层缓存判断，直接发起） */
  reload: () => Promise<void>
  /** 当前选项列表 */
  options: DictItem[]
}
