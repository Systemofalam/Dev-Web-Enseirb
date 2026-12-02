import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import FavoritesView from '../views/FavoritesView.vue'

describe('FavoritesView', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('affiche les favoris présents', () => {
    const wrapper = mount(FavoritesView)

    expect(wrapper.find('h1').text()).toBe('Mes favoris')
    expect(wrapper.findAll('li')).toHaveLength(2)
    expect(wrapper.text()).toContain('Inception')
    expect(wrapper.text()).toContain('Breaking Bad')
  })

  it('affiche la note et le commentaire lorsqu’ils sont renseignés', () => {
    const wrapper = mount(FavoritesView)
    const inception = wrapper.findAll('li')[0]

    expect(inception.text()).toContain('5')
    expect(inception.text()).toContain('Un film incroyable !')
    expect(wrapper.findAll('li')[1].text()).not.toContain('Un film incroyable !')
  })

  it('déclenche la suppression pour le favori sélectionné', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    const wrapper = mount(FavoritesView)

    await wrapper.findAll('button')[1].trigger('click')

    expect(log).toHaveBeenCalledWith('favori supprimé :', 2)
  })
})
