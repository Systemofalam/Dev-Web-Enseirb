import { beforeEach, describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import App from '../App.vue'
import router from '../router'

describe('App', () => {
  beforeEach(async () => {
    await router.push('/')
    await router.isReady()
  })

  it('affiche les liens de navigation', () => {
    const wrapper = mount(App, { global: { plugins: [createPinia(), router] } })

    expect(wrapper.find('a[href="/"]').text()).toBe('Accueil')
    expect(wrapper.find('a[href="/search"]').text()).toBe('Recherche')
    expect(wrapper.find('a[href="/favorites"]').text()).toBe('Favoris')
    expect(wrapper.find('a[href="/auth"]').text()).toBe('Connexion')
  })

  it.each([
    ['/search', 'Recherche'],
    ['/favorites', 'Mes favoris'],
    ['/auth', 'Connexion'],
  ])('navigue vers %s et affiche la page correspondante', async (path, pageTitle) => {
    const wrapper = mount(App, { global: { plugins: [router] } })

    await router.push(path)
    await flushPromises()

    expect(router.currentRoute.value.path).toBe(path)
    expect(wrapper.text()).toContain(pageTitle)
  })
})
