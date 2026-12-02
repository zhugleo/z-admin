/**
 * withInstall —— 为组件附加 install 方法，支持 app.use 全量注册与单组件按需引入。
 * 自建实现，不引入第三方工具库（见 docs/guide/contract.md §6）。
 */
import type { App, Component, Plugin } from 'vue'

/** 带 install 能力的组件类型 */
export type WithInstall<T extends Component> = T & Plugin

/**
 * 包装组件，使其同时可作为普通组件与插件使用。
 *
 * @param comp 目标组件
 * @param name 全局注册名（需符合组件契约里约定的 PascalCase 名称）
 */
export function withInstall<T extends Component>(comp: T, name: string): WithInstall<T> {
  const installed = comp as WithInstall<T>
  installed.install = (app: App): void => {
    app.component(name, installed)
  }
  return installed
}
