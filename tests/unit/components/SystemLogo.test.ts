/** 系统 Logo：主题自适应内联 SVG、自定义图片与加载失败回退。 */
import { describe, expect, it } from 'vitest'
import SystemLogo from '@/components/SystemLogo/src/system-logo.vue'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

describe('components / SystemLogo', () => {
  it('默认渲染 Z 徽章 SVG，颜色消费主题变量，尺寸按 size 设置', async () => {
    const { wrapper } = await mountWithPlugins(SystemLogo, { props: { size: 38 } })
    const mark = wrapper.find('.system-logo__mark')
    expect(mark.exists()).toBe(true)
    expect(mark.find('circle').attributes('fill')).toContain('var(--admin-sidebar-logo-bg')
    expect(mark.find('.system-logo__glow').attributes('stroke')).toContain('var(--admin-logo-glow')
    expect(mark.findAll('path').some(p => p.attributes('stroke') === 'currentColor')).toBe(true)
    expect(wrapper.attributes('style')).toContain('width: 38px')
  })

  it('传入 src 时展示图片，隐藏内置 SVG', async () => {
    const { wrapper } = await mountWithPlugins(SystemLogo, {
      props: { src: '/logo.png' },
    })
    expect(wrapper.find('img').attributes('src')).toBe('/logo.png')
    expect(wrapper.find('.system-logo__mark').exists()).toBe(false)
  })

  it('图片加载失败回退到内置 SVG', async () => {
    const { wrapper } = await mountWithPlugins(SystemLogo, {
      props: { src: '/broken.png' },
    })
    await wrapper.find('img').trigger('error')
    expect(wrapper.find('.system-logo__mark').exists()).toBe(true)
  })
})
