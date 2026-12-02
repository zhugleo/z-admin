/**
 * ReAvatar 补充分支：头像加载失败后替换地址可恢复图片展示、空用户名占位。
 */
import { describe, expect, it } from 'vitest'
import ReAvatar from '@/components/ReAvatar'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

describe('ReAvatar / 失败恢复', () => {
  it('图片加载失败后更换 avatar 地址：重新尝试渲染图片', async () => {
    const { wrapper } = await mountWithPlugins(ReAvatar, {
      props: { avatar: '/broken.png', name: '管理员' },
    })
    await wrapper.get('img').trigger('error')
    expect(wrapper.find('.user-avatar--text').exists()).toBe(true)

    await wrapper.setProps({ avatar: '/fixed.png' })
    const image = wrapper.get('img.user-avatar--image')
    expect(image.attributes('src')).toBe('/fixed.png')
  })

  it('未提供用户名：占位问号并按首位调色板取色', async () => {
    const { wrapper } = await mountWithPlugins(ReAvatar, { props: {} })
    const text = wrapper.get('.user-avatar--text')
    expect(text.text()).toBe('?')
    expect((text.element as HTMLElement).style.backgroundColor).toBe('rgb(64, 128, 255)')
  })

  it('用户名仅空白字符：同样回退问号占位', async () => {
    const { wrapper } = await mountWithPlugins(ReAvatar, { props: { name: '   ' } })
    expect(wrapper.get('.user-avatar--text').text()).toBe('?')
  })

  it('size 控制尺寸与字号下限（小于 26 时字号不低于 11px）', async () => {
    const { wrapper } = await mountWithPlugins(ReAvatar, {
      props: { name: 'admin', size: 20 },
    })
    const style = (wrapper.get('.user-avatar--text').element as HTMLElement).style
    expect(style.width).toBe('20px')
    expect(style.height).toBe('20px')
    expect(style.fontSize).toBe('11px')
  })
})
