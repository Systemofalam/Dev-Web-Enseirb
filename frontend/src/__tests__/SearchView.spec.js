import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import SearchView from '../views/SearchView.vue'

describe('SearchView', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('affiche le champ et le bouton de recherche', () => {
    const wrapper = mount(SearchView)

    expect(wrapper.find('h1').text()).toBe('Recherche')
    expect(wrapper.find('input').attributes('placeholder')).toBe(
      "Titre d'un film ou d'une série",
    )
    expect(wrapper.get('button[type="submit"]').text()).toBe('Rechercher')
  })

  it('affiche les œuvres dont le titre correspond sans tenir compte de la casse', async () => {
    const wrapper = mount(SearchView)

    await wrapper.find('input').setValue('INCEPTION')
    await wrapper.find('form').trigger('submit')

    expect(wrapper.findAll('li')).toHaveLength(1)
    expect(wrapper.find('li').text()).toContain('Inception')
    expect(wrapper.find('li').text()).toContain('movie')
    expect(wrapper.find('li').text()).toContain('2010')
  })

  it('affiche un message lorsqu’aucune œuvre ne correspond', async () => {
    const wrapper = mount(SearchView)

    await wrapper.find('input').setValue('Titre inexistant')
    await wrapper.find('form').trigger('submit')

    expect(wrapper.findAll('li')).toHaveLength(0)
    expect(wrapper.text()).toContain('Aucun résultat')
  })

  it('permet d’ajouter un résultat aux favoris', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    const wrapper = mount(SearchView)

    await wrapper.find('input').setValue('Inception')
    await wrapper.find('form').trigger('submit')
    await wrapper.get('button:not([type="submit"])').trigger('click')

    expect(log).toHaveBeenCalledWith('favori ajouté :', 'Inception')
  })
})
