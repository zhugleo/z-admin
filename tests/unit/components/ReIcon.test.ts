/**
 * ReIcon 统一图标渲染器：各来源分支、SVG 清洗、缺失占位。
 * 图标方案的对外承诺都落在这里，改动 resolver/renderer 时以本文件为准。
 */
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import ReIcon, { addIconifyCollection, localIconNames, parseIcon } from '@/components/ReIcon'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

describe('ReIcon / 来源解析', () => {
  it('ivu/ 与裸 ionicons 名归到 view-ui-plus', () => {
    expect(parseIcon('ivu/ios-home').kind).toBe('ivu')
    expect(parseIcon('ios-home').kind).toBe('ivu')
    expect(parseIcon('ios-home').name).toBe('ios-home')
  })

  it('local/ 与命中内置集的裸名归到内置 SVG', () => {
    expect(parseIcon('local/setting')).toMatchObject({ kind: 'local', name: 'setting' })
    expect(parseIcon('search').kind).toBe('local')
  })

  it('iconify 三种写法归一为 集合 + 图标名', () => {
    expect(parseIcon('iconify/lucide:house')).toMatchObject({ prefix: 'lucide', name: 'house' })
    expect(parseIcon('iconify/lucide/house')).toMatchObject({ prefix: 'lucide', name: 'house' })
    expect(parseIcon('iconify/house')).toMatchObject({ prefix: 'ph', name: 'house' })
  })

  it('iconfont / sprite 前缀与 icon- 名称归一', () => {
    expect(parseIcon('iconfont/icon-home')).toMatchObject({ kind: 'iconfont', name: 'home' })
    expect(parseIcon('sprite/logo')).toMatchObject({ kind: 'sprite', name: 'logo' })
  })

  it('无法识别的写法与空值不报错，归为 none', () => {
    expect(parseIcon('ep/home-filled').kind).toBe('none')
    expect(parseIcon(undefined).kind).toBe('none')
    expect(parseIcon('   ').kind).toBe('none')
  })

  it('内置图标集可枚举', () => {
    expect(localIconNames()).toContain('setting')
    expect(localIconNames()).toContain('close')
  })
})

describe('ReIcon / 渲染', () => {
  it('内置 SVG 按 size 输出尺寸与 viewBox', async () => {
    const { wrapper } = await mountWithPlugins(ReIcon, {
      props: { icon: 'local/setting', size: 18 },
    })
    const svg = wrapper.find('svg')
    expect(svg.exists()).toBe(true)
    expect(svg.attributes('width')).toBe('18')
    expect(svg.attributes('height')).toBe('18')
    expect(svg.attributes('viewBox')).toBe('0 0 24 24')
  })

  it('ivu 来源渲染成 view-ui-plus 字体图标', async () => {
    const { wrapper } = await mountWithPlugins(ReIcon, { props: { icon: 'ivu/ios-home' } })
    expect(wrapper.find('.ivu-icon').exists()).toBe(true)
    expect(wrapper.find('.ivu-icon-ios-home').exists()).toBe(true)
  })

  it('组件来源直接渲染（承接 unplugin-icons 产物）', async () => {
    const Custom = () => h('i', { class: 'compiled-icon' })
    const { wrapper } = await mountWithPlugins(ReIcon, { props: { icon: Custom } })
    expect(wrapper.find('.compiled-icon').exists()).toBe(true)
  })

  it('iconify 来源走本地注册表，断网可用', async () => {
    addIconifyCollection({
      prefix: 'testset',
      icons: { dot: { body: '<circle cx="12" cy="12" r="4" fill="currentColor"/>' } },
    })
    const { wrapper } = await mountWithPlugins(ReIcon, {
      props: { icon: 'iconify/testset:dot', size: 20 },
    })
    const svg = wrapper.find('svg')
    expect(svg.exists()).toBe(true)
    expect(svg.html()).toContain('circle')
    expect(svg.attributes('viewBox')).toBe('0 0 24 24')
  })

  it('iconfont 来源输出 font-class', async () => {
    const { wrapper } = await mountWithPlugins(ReIcon, { props: { icon: 'iconfont/home' } })
    const el = wrapper.find('i.iconfont')
    expect(el.exists()).toBe(true)
    expect(el.classes()).toContain('icon-home')
  })

  it('sprite 来源输出 use 引用', async () => {
    const { wrapper } = await mountWithPlugins(ReIcon, { props: { icon: 'sprite/logo' } })
    expect(wrapper.find('use').attributes('href')).toBe('#logo')
  })

  it('svg 源码渲染前清洗脚本与事件属性', async () => {
    const { wrapper } = await mountWithPlugins(ReIcon, {
      props: {
        svg: '<svg viewBox="0 0 10 10"><script>alert(1)</script><rect width="10" height="10" onclick="alert(2)"/></svg>',
      },
    })
    const html = wrapper.html()
    expect(html).toContain('rect')
    expect(html).not.toContain('script')
    expect(html).not.toContain('onclick')
  })

  it('fallback=text 时用首字占位，dot 时用点号', async () => {
    const text = await mountWithPlugins(ReIcon, {
      props: { icon: 'ep/unknown', fallback: 'text', fallbackText: '系统' },
    })
    expect(text.wrapper.find('.re-icon--fallback').text()).toBe('系')

    const dot = await mountWithPlugins(ReIcon, { props: { fallback: 'dot' } })
    expect(dot.wrapper.find('.re-icon--fallback').text()).toBe('·')
  })

  it('fallback=none 且无可渲染图标时不输出节点', async () => {
    const { wrapper } = await mountWithPlugins(ReIcon, { props: { icon: 'ep/unknown' } })
    expect(wrapper.find('.re-icon').exists()).toBe(false)
  })
})
