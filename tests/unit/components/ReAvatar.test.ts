/** 头像组件：有图用图、无图/加载失败回退文字头像，且同一账号底色稳定。 */
import { describe, expect, it } from 'vitest'
import ReAvatar from '@/components/ReAvatar'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

describe('components / ReAvatar', () => {
  it('有头像地址时渲染图片', async () => {
    const { wrapper } = await mountWithPlugins(ReAvatar, {
      props: { avatar: '/avatar.png', name: '管理员' },
    })
    const image = wrapper.find('img.user-avatar')
    expect(image.exists()).toBe(true)
    expect(image.attributes('src')).toBe('/avatar.png')
  })

  it('没有头像时按用户名首字生成文字头像', async () => {
    const { wrapper } = await mountWithPlugins(ReAvatar, {
      props: { name: 'admin' },
    })
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.find('.user-avatar--text').text()).toBe('A')
  })

  it('图片加载失败后回退文字头像', async () => {
    const { wrapper } = await mountWithPlugins(ReAvatar, {
      props: { avatar: '/broken.png', name: '管理员' },
    })
    await wrapper.find('img').trigger('error')
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.find('.user-avatar--text').text()).toBe('管')
  })

  it('同名账号底色一致，不同名账号底色不同', async () => {
    const first = await mountWithPlugins(ReAvatar, { props: { name: 'admin' } })
    const second = await mountWithPlugins(ReAvatar, { props: { name: 'admin' } })
    const third = await mountWithPlugins(ReAvatar, { props: { name: 'other' } })
    const bg = (wrapper: typeof first.wrapper): string =>
      (wrapper.find('.user-avatar--text').element as HTMLElement).style.backgroundColor
    expect(bg(first.wrapper)).toBe(bg(second.wrapper))
    expect(bg(first.wrapper)).not.toBe(bg(third.wrapper))
  })
})
