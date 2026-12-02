/// <reference types="vite/client" />

/** 工程约定的 VITE_ 环境变量类型补全（见根目录 .env* 文件） */
interface ImportMetaEnv {
  readonly VITE_PORT: string
  readonly VITE_PUBLIC_PATH: string
  readonly VITE_ROUTER_HISTORY: string
  readonly VITE_CDN: string
  readonly VITE_COMPRESSION: string
  readonly VITE_ENV_NAME: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
