import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import FavoritesView from '../views/FavoritesView.vue'

async function mountFavoritesView(fetchMock) {
  const pinia = createPinia()
  setActivePinia(pinia)
  vi.stubGlobal('fetch', fetchMock)
  localStorage.setItem('accessToken', 'access-token')
  localStorage.setItem('refreshToken', 'refresh-token')
  const auth = useAuthStore()
  auth.accessToken = 'access-token'
  auth.refreshToken = 'refresh-token'
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/favorites', name: 'favorites', component: FavoritesView },
      { path: '/auth', name: 'auth', component: { template: '<h1>Connexion</h1>' } },
    ],
  })
  await router.push('/favorites')
  await router.isReady()
  const wrapper = mount(FavoritesView, { global: { plugins: [pinia, router] } })

  return { wrapper, router, auth }
}

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }
}

const favoriteResults = [
  {
    id: 1,
    tmdbId: 550,
    title: 'Fight Club',
    type: 'movie',
    rating: 5,
    comment: 'Excellent film',
    poster: 'https://example.org/fight-club.jpg',
  },
  {
    id: 2,
    tmdbId: 1396,
    title: 'Breaking Bad',
    type: 'tv',
    rating: 0,
    comment: '',
    poster: null,
  },
]

describe('FavoritesView', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('charge et affiche les favoris retournés par l’API', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(favoriteResults))
    const { wrapper } = await mountFavoritesView(fetchMock)

    await wrapper.vm.$nextTick()
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledWith('/api/me/favorites', {
      headers: { Authorization: 'Bearer access-token' },
    })
    expect(wrapper.findAll('li')).toHaveLength(2)
    expect(wrapper.text()).toContain('Fight Club')
    expect(wrapper.text()).toContain('Breaking Bad')
    expect(wrapper.text()).toContain('Série')
  })

  it('affiche l’indicateur de chargement pendant la requête', async () => {
    let resolveFetch
    const fetchMock = vi.fn(() => new Promise((resolve) => {
      resolveFetch = resolve
    }))
    const { wrapper } = await mountFavoritesView(fetchMock)

    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('Chargement…')

    resolveFetch(jsonResponse([]))
    await flushPromises()

    expect(wrapper.text()).toContain("Aucun favori pour l'instant.")
  })

  it('affiche une note et un commentaire lorsqu’ils sont présents', async () => {
    const { wrapper } = await mountFavoritesView(
      vi.fn().mockResolvedValue(jsonResponse(favoriteResults)),
    )

    await wrapper.vm.$nextTick()
    await flushPromises()

    const fightClub = wrapper.findAll('li')[0]
    expect(fightClub.text()).toContain('5/5')
    expect(fightClub.text()).toContain('Excellent film')
    expect(wrapper.findAll('li')[1].text()).not.toContain('Excellent film')
  })

  it('affiche une erreur si le chargement échoue', async () => {
    const { wrapper } = await mountFavoritesView(
      vi.fn().mockResolvedValue(jsonResponse({}, 500)),
    )

    await wrapper.vm.$nextTick()
    await flushPromises()

    expect(wrapper.find('.error').text()).toBe('Erreur 500')
  })

  it('supprime le favori sélectionné après la réponse de l’API', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse(favoriteResults))
      .mockResolvedValueOnce(jsonResponse(null, 204))
    const { wrapper } = await mountFavoritesView(fetchMock)

    await wrapper.vm.$nextTick()
    await flushPromises()
    await wrapper.findAll('button')[0].trigger('click')
    await flushPromises()

    expect(fetchMock.mock.calls[1][0]).toBe('/api/me/favorites/1')
    expect(fetchMock.mock.calls[1][1]).toEqual({
      method: 'DELETE',
      headers: { Authorization: 'Bearer access-token' },
    })
    expect(wrapper.findAll('li')).toHaveLength(1)
    expect(wrapper.text()).not.toContain('Fight Club')
    expect(wrapper.text()).toContain('Breaking Bad')
  })

  it('redirige vers la connexion si le chargement constate une session expirée', async () => {
    const { wrapper, router, auth } = await mountFavoritesView(
      vi.fn().mockResolvedValue(jsonResponse({ error: 'Authentification requise' }, 401)),
    )

    await wrapper.vm.$nextTick()
    await flushPromises()

    expect(auth.isLoggedIn).toBe(false)
    expect(router.currentRoute.value.name).toBe('auth')
    expect(router.currentRoute.value.query.redirect).toBe('/favorites')
  })
})
