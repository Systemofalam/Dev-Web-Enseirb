import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'

import HomeView from '../views/HomeView.vue'
import { routes } from '../router'

// Mode mock (.env.test) : les listes viennent des fixtures src/mocks/
describe('HomeView trending carousels', () => {
  it('renders movie and tv carousels with their items', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const router = createRouter({ history: createMemoryHistory(), routes })
    router.push('/')
    await router.isReady()

    const wrapper = mount(HomeView, { global: { plugins: [router, pinia] } })
    await flushPromises()

    // Les fixtures sont importées dynamiquement : on attend que les cartes apparaissent
    await vi.waitFor(() => {
      expect(
        wrapper.find('[aria-label="Films tendances"]').findAll('.carousel-item').length,
      ).toBeGreaterThan(0)
      expect(
        wrapper.find('[aria-label="Séries tendances"]').findAll('.carousel-item').length,
      ).toBeGreaterThan(0)
    })
  })
})
