/**
 * 组件示例静态路由（进入菜单）
 *
 * 走 staticModules glob 扫描自动注册，无需手工接线。
 * component 走 resolveView：glob 命中 src/views/demo/** 则懒加载真实页面。
 */
import type { RouteRecordRaw } from 'vue-router'
import { resolveLayout, resolveView } from './resolve'
import { LayoutPlaceholder, Placeholder } from './placeholders'

const demoRoute: RouteRecordRaw = {
  path: '/demo',
  name: 'Demo',
  component: resolveLayout(LayoutPlaceholder),
  redirect: '/demo/pro-table',
  meta: { title: '组件示例', icon: 'ivu/ios-grid-outline', rank: 4 },
  children: [
    {
      path: '/demo/pro-table',
      name: 'DemoProTable',
      component: resolveView('demo/pro-table-demo', Placeholder('表格示例')),
      meta: { title: '表格示例', icon: 'ivu/ios-grid-outline', keepAlive: true },
    },
    {
      path: '/demo/pro-form',
      name: 'DemoProForm',
      component: resolveView('demo/pro-form-demo', Placeholder('表单示例')),
      meta: { title: '表单示例', icon: 'ivu/ios-document-outline', keepAlive: true },
    },
    {
      path: '/demo/detail-page',
      name: 'DemoDetailPage',
      component: resolveView('demo/detail-page-demo', Placeholder('详情示例')),
      meta: { title: '详情示例', icon: 'ivu/ios-albums-outline', keepAlive: true },
    },
    {
      path: '/demo/dict-select',
      name: 'DemoDictSelect',
      component: resolveView('demo/dict-select-demo', Placeholder('字典示例')),
      meta: { title: '字典示例', icon: 'ivu/ios-list-box-outline', keepAlive: true },
    },
    {
      path: '/demo/qrcode',
      name: 'DemoQrCode',
      component: resolveView('demo/qrcode-demo', Placeholder('二维码示例')),
      meta: { title: '二维码示例', icon: 'ivu/ios-qr-scanner', keepAlive: true },
    },
    {
      path: '/demo/barcode',
      name: 'DemoBarcode',
      component: resolveView('demo/barcode-demo', Placeholder('条形码示例')),
      meta: { title: '条形码示例', icon: 'ivu/ios-barcode-outline', keepAlive: true },
    },
    {
      path: '/demo/rich-editor',
      name: 'DemoRichEditor',
      component: resolveView('demo/rich-editor-demo', Placeholder('富文本示例')),
      meta: { title: '富文本示例', icon: 'ivu/ios-create-outline', keepAlive: true },
    },
    {
      path: '/demo/upload',
      name: 'DemoUpload',
      component: resolveView('demo/upload-demo', Placeholder('上传示例')),
      meta: { title: '上传示例', icon: 'ivu/ios-cloud-upload-outline', keepAlive: true },
    },
    {
      path: '/demo/directives',
      name: 'DemoDirectives',
      component: resolveView('demo/directives-demo', Placeholder('指令示例')),
      meta: { title: '指令示例', icon: 'ivu/ios-flash-outline', keepAlive: true },
    },
    /**
     * 多级路由示例：菜单渲染保留原始树（SidebarItem 递归），路由注册走拍平后的
     * 完整绝对路径，因此三级页面可直接命中，不需要中间目录参与渲染。
     * showParent 强制保留单子项父级，否则菜单会折叠成一条叶子看不出层级。
     */
    {
      path: '/demo/nested',
      name: 'DemoNested',
      component: resolveLayout(LayoutPlaceholder),
      redirect: '/demo/nested/level2/level3',
      meta: { title: '多级路由', icon: 'ivu/ios-menu', rank: 5, showParent: true },
      children: [
        {
          path: '/demo/nested/level2',
          name: 'DemoNestedLevel2',
          component: resolveLayout(LayoutPlaceholder),
          redirect: '/demo/nested/level2/level3',
          meta: { title: '二级菜单', icon: 'ivu/ios-folder-outline', showParent: true },
          children: [
            {
              path: '/demo/nested/level2/level3',
              name: 'DemoNestedLevel3',
              component: resolveView('demo/route-demo', Placeholder('三级页面')),
              meta: { title: '三级页面', icon: 'ivu/ios-document-outline', keepAlive: true },
            },
          ],
        },
      ],
    },
    /** 外链路由：meta.link 让菜单项新窗口打开外部站点，不进入内部路由 */
    {
      path: '/demo/external',
      name: 'DemoExternal',
      component: Placeholder('外链跳转'),
      meta: {
        title: '外链示例',
        icon: 'ivu/ios-link-outline',
        rank: 6,
        link: 'https://vuejs.org/',
      },
    },
    /** iframe 路由：meta.frameSrc 由内容出口替换为 iframe 容器，指向同源静态页保证可达 */
    {
      path: '/demo/iframe',
      name: 'DemoIframe',
      component: Placeholder('内嵌页面'),
      meta: {
        title: 'iframe 示例',
        icon: 'ivu/ios-desktop-outline',
        rank: 7,
        frameSrc: '/iframe-demo.html',
      },
    },
  ],
}

export default demoRoute
