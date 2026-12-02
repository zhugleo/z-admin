/**
 * SystemLogo 补充分支：图片加载失败回退到内置 SVG，src 变化后重新尝试加载。
 */
import { describe, expect, it } from 'vitest'
import SystemLogo from '@/components/SystemLogo/src/system-logo.vue'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

describe('SystemLogo / 图片回退', () => {
  it('加载失败回退 SVG，src 变化后重新渲染图片', async () => {
    const { wrapper } = await mountWithPlugins(SystemLogo, { props: { src: '/logo-a.png' } })
    expect(wrapper.get('img').attributes('src')).toBe('/logo-a.png')

    await wrapper.get('img').trigger('error')
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.find('.system-logo__mark').exists()).toBe(true)

    await wrapper.setProps({ src: '/logo-b.png' })
    expect(wrapper.get('img').attributes('src')).toBe('/logo-b.png')
  })
})
