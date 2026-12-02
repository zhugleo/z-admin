import { describe, expect, it } from 'vitest'
import ReText from '@/components/ReText'
import { axeComponent } from '../../utils/axe'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

describe('axe 冒烟', () => {
  it('ReText 无可访问性违规', async () => {
    const { wrapper } = await mountWithPlugins(ReText, {
      props: { text: '可访问性冒烟' },
    })
    const results = await axeComponent(wrapper.element as HTMLElement)
    expect(results).toHaveNoViolations()
  })
})
