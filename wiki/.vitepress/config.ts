import { defineConfig } from 'vitepress'

/**
 * VitePress 配置：文档站根目录为 wiki/。
 * docs/ 保存长期有效的契约、规范与组件参考，不参与本站点构建。
 * 侧栏按新手阅读顺序组织：先跑起来，再懂配置、接口和扩展。
 */
export default defineConfig({
  title: 'z-admin 项目 Wiki',
  description: 'z-admin 上手、配置与二次开发指南',
  lang: 'zh-CN',
  lastUpdated: true,
  cleanUrls: true,

  head: [['meta', { name: 'theme-color', content: '#2d8cf0' }]],

  markdown: {
    // 示例容器保留给后续可能加入的可运行示例页
    container: {
      demo: { title: '示例' },
    },
  },

  themeConfig: {
    nav: [
      { text: '首页', link: '/' },
      { text: '快速开始', link: '/01-快速开始' },
      { text: '后端对接', link: '/05-后端接口对接' },
      { text: '组件库', link: '/09-组件库' },
      { text: '二次开发', link: '/11-二次开发' },
    ],

    search: {
      provider: 'local',
    },

    sidebar: [
      {
        text: '入门',
        items: [
          { text: '01 快速开始', link: '/01-快速开始' },
          { text: '02 项目结构', link: '/02-项目结构' },
          { text: '03 平台配置', link: '/03-平台配置' },
        ],
      },
      {
        text: '核心机制',
        items: [
          { text: '04 路由与菜单', link: '/04-路由与菜单' },
          { text: '05 后端接口对接', link: '/05-后端接口对接' },
          { text: '06 工具库', link: '/06-工具库' },
          { text: '07 主题与样式', link: '/07-主题与样式' },
          { text: '08 权限控制', link: '/08-权限控制' },
        ],
      },
      {
        text: '开发参考',
        items: [
          { text: '09 组件库', link: '/09-组件库' },
          { text: '10 插件与构建', link: '/10-插件与构建' },
          { text: '11 二次开发', link: '/11-二次开发' },
          { text: '12 全局指令', link: '/12-全局指令' },
          { text: '13 质量门禁与发布', link: '/13-质量门禁与发布' },
        ],
      },
    ],

    socialLinks: [],
    footer: {
      message: 'z-admin 项目 Wiki',
      copyright: 'Copyright © 2026',
    },
  },
})
