import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import App from '../App.vue'
import { routes } from '../router'
import { useAuthStore } from '../stores/auth'

async function mountApp(path = '/') {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.push(path)
  await router.isReady()

  const wrapper = mount(App, { global: { plugins: [router, pinia] } })
  await flushPromises()
  return { wrapper, router }
}

describe('App', () => {
  beforeEach(() => {
    localStorage.clear()
    // Les favoris se chargent à la connexion : on évite tout appel réseau réel pendant les tests
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response('[]', { status: 200 }))),
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renders the navigation header', async () => {
    const { wrapper } = await mountApp('/')

    expect(wrapper.text()).toContain('SeenFlix')
    expect(wrapper.text()).toContain('Bienvenue')
  })

  it('shows login and register links when logged out', async () => {
    const { wrapper } = await mountApp('/')

    const text = wrapper.find('.site-nav').text()
    expect(text).toContain('Connexion')
    expect(text).toContain('Inscription')
    expect(text).not.toContain('Déconnexion')
  })

  it('replaces login and register links with logout when logged in', async () => {
    const { wrapper } = await mountApp('/')
    useAuthStore().setSession({ accessToken: 'token', user: { email: 'alice@example.org' } })
    await flushPromises()

    const text = wrapper.find('.site-nav').text()
    expect(text).toContain('Déconnexion')
    expect(text).not.toContain('Connexion')
    expect(text).not.toContain('Inscription')
  })

  it('logs out and returns home when clicking logout', async () => {
    const { wrapper, router } = await mountApp('/')
    const auth = useAuthStore()
    auth.setSession({ accessToken: 'token', user: { email: 'alice@example.org' } })
    await flushPromises()

    await wrapper.find('.nav-button').trigger('click')
    await flushPromises()

    expect(auth.isAuthenticated).toBe(false)
    expect(router.currentRoute.value.path).toBe('/')
    expect(wrapper.find('.site-nav').text()).toContain('Connexion')
  })
})
