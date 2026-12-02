import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import SearchView from '../views/SearchView.vue'

// existingFavorites : réponse de GET /me/favorites, appelé à l'ouverture de la page
// quand l'utilisateur est connecté (pour griser les œuvres déjà en favori)
async function mountSearchView({ loggedIn = false, existingFavorites = [] } = {}) {
  const pinia = createPinia()
  setActivePinia(pinia)
  if (loggedIn) {
    localStorage.setItem('accessToken', 'access-token')
    localStorage.setItem('refreshToken', 'refresh-token')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(existingFavorites)))
  }
  const auth = useAuthStore()
  if (loggedIn) {
    auth.accessToken = 'access-token'
    auth.refreshToken = 'refresh-token'
  }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/search', name: 'search', component: SearchView },
      { path: '/auth', name: 'auth', component: { template: '<h1>Connexion</h1>' } },
    ],
  })
  await router.push('/search')
  await router.isReady()
  const wrapper = mount(SearchView, { global: { plugins: [pinia, router] } })
  await flushPromises() // laisse loadFavorites() se terminer

  return { wrapper, router, auth }
}

// Lance une recherche avec le fetch fourni (qui doit d'abord répondre aux résultats)
async function searchFor(wrapper, keyword) {
  await wrapper.find('input').setValue(keyword)
  await wrapper.find('form').trigger('submit')
  await flushPromises()
}

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }
}

const searchResults = [
  {
    id: 550,
    type: 'movie',
    title: 'Fight Club',
    releaseDate: '1999-10-15',
    poster: 'https://example.org/fight-club.jpg',
  },
  {
    id: 1396,
    type: 'tv',
    title: 'Breaking Bad',
    releaseDate: '2008-01-20',
    poster: null,
  },
]

function getSearchResults() {
  return structuredClone(searchResults)
}

describe('SearchView', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('affiche le champ et le bouton de recherche', async () => {
    const { wrapper } = await mountSearchView()

    expect(wrapper.find('h1').text()).toBe('Recherche')
    expect(wrapper.find('input').attributes('placeholder')).toBe(
      "Titre d'un film ou d'une série",
    )
    expect(wrapper.get('button[type="submit"]').text()).toBe('Rechercher')
  })

  it('envoie le mot-clé et affiche les résultats retournés par l’API', async () => {
    const { wrapper } = await mountSearchView()
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(getSearchResults()))
    vi.stubGlobal('fetch', fetchMock)

    await wrapper.find('input').setValue('  Fight Club  ')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledWith('/api/media/search?q=Fight+Club')
    expect(wrapper.findAll('li')).toHaveLength(2)
    expect(wrapper.text()).toContain('Fight Club')
    expect(wrapper.text()).toContain('Breaking Bad')
    expect(wrapper.text()).toContain('1999')
    expect(wrapper.text()).toContain('Série')
  })

  it('ne lance pas de recherche avec un mot-clé vide', async () => {
    const { wrapper } = await mountSearchView()
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    await wrapper.find('input').setValue('   ')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(fetchMock).not.toHaveBeenCalled()
    expect(wrapper.text()).not.toContain('Aucun résultat')
  })

  it('affiche un message lorsqu’aucune œuvre ne correspond', async () => {
    const { wrapper } = await mountSearchView()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse([])))

    await wrapper.find('input').setValue('Titre inexistant')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.findAll('li')).toHaveLength(0)
    expect(wrapper.text()).toContain('Aucun résultat')
  })

  it('affiche une erreur lorsque la recherche échoue', async () => {
    const { wrapper } = await mountSearchView()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      jsonResponse({ error: 'Service indisponible' }, 502),
    ))

    await wrapper.find('input').setValue('Fight Club')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.find('.error').text()).toBe('Service indisponible')
    expect(wrapper.text()).not.toContain('Aucun résultat')
  })

  it('n’affiche pas le bouton favori si l’utilisateur n’est pas connecté', async () => {
    const { wrapper } = await mountSearchView()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(getSearchResults())))

    await searchFor(wrapper, 'Fight Club')

    expect(wrapper.find('.fav-button').exists()).toBe(false)
  })

  it('affiche la note TMDB sur l’affiche quand elle existe', async () => {
    const { wrapper } = await mountSearchView()
    const results = getSearchResults()
    results[0].rating = 8.433
    results[1].rating = 0 // 0 = pas encore noté chez TMDB → pas de badge
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(results)))

    await searchFor(wrapper, 'Fight Club')

    const badges = wrapper.findAll('.rating')
    expect(badges).toHaveLength(1)
    expect(badges[0].text()).toBe('★ 8.4')
  })

  it('grise le bouton des œuvres déjà en favori', async () => {
    const { wrapper } = await mountSearchView({
      loggedIn: true,
      existingFavorites: [{ id: 7, tmdbId: 1396, type: 'tv', title: 'Breaking Bad' }],
    })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(getSearchResults())))

    await searchFor(wrapper, 'Fight Club')

    const [fightClub, breakingBad] = wrapper.findAll('.fav-button')
    expect(fightClub.text()).toBe('+ Favoris')
    expect(fightClub.attributes('disabled')).toBeUndefined()
    expect(breakingBad.text()).toBe('Dans mes favoris')
    expect(breakingBad.attributes('disabled')).toBeDefined()
  })

  it('ouvre la modale au clic sur « + Favoris » sans appeler l’API', async () => {
    const { wrapper } = await mountSearchView({ loggedIn: true })
    const fetchMock = vi.fn().mockResolvedValueOnce(jsonResponse(getSearchResults()))
    vi.stubGlobal('fetch', fetchMock)

    await searchFor(wrapper, 'Fight Club')
    await wrapper.get('.fav-button').trigger('click')

    expect(wrapper.find('dialog').exists()).toBe(true)
    expect(wrapper.get('dialog h2').text()).toBe('Fight Club')
    expect(fetchMock).toHaveBeenCalledTimes(1) // seulement la recherche

    await wrapper.get('dialog .secondary').trigger('click') // Annuler
    expect(wrapper.find('dialog').exists()).toBe(false)
  })

  it('ajoute un favori avec la note, le commentaire et le token de session', async () => {
    const { wrapper } = await mountSearchView({ loggedIn: true })
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse(getSearchResults()))
      .mockResolvedValueOnce(jsonResponse({ id: 3 }, 201))
    vi.stubGlobal('fetch', fetchMock)

    await searchFor(wrapper, 'Fight Club')
    await wrapper.get('.fav-button').trigger('click')
    await wrapper.findAll('dialog .star')[3].trigger('click') // 4 étoiles
    await wrapper.get('dialog textarea').setValue('  Culte  ')
    await wrapper.get('dialog form').trigger('submit')
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock.mock.calls[1][0]).toBe('/api/me/favorites')
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe('Bearer access-token')
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({
      tmdbId: 550,
      type: 'movie',
      title: 'Fight Club',
      poster: 'https://example.org/fight-club.jpg',
      rating: 4,
      comment: 'Culte', // espaces retirés par la modale
    })
    expect(wrapper.find('dialog').exists()).toBe(false)
    expect(wrapper.get('.fav-button').text()).toBe('✓ Ajouté !')
  })

  it('garde la modale ouverte et affiche l’erreur si l’ajout échoue', async () => {
    const { wrapper } = await mountSearchView({ loggedIn: true })
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(jsonResponse(getSearchResults()))
      .mockResolvedValueOnce(jsonResponse({ error: 'tmdbId invalide' }, 400)))

    await searchFor(wrapper, 'Fight Club')
    await wrapper.get('.fav-button').trigger('click')
    await wrapper.get('dialog form').trigger('submit')
    await flushPromises()

    expect(wrapper.find('dialog').exists()).toBe(true)
    expect(wrapper.get('dialog .error').text()).toBe('tmdbId invalide')
  })

  it('redirige vers la connexion si la session a expiré lors de l’ajout', async () => {
    const { wrapper, router, auth } = await mountSearchView({ loggedIn: true })
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse(getSearchResults()))
      .mockResolvedValueOnce(jsonResponse({ error: 'Authentification requise' }, 401))
    vi.stubGlobal('fetch', fetchMock)

    await searchFor(wrapper, 'Fight Club')
    await wrapper.get('.fav-button').trigger('click')
    await wrapper.get('dialog form').trigger('submit')
    await flushPromises()

    expect(auth.isLoggedIn).toBe(false)
    expect(router.currentRoute.value.name).toBe('auth')
    expect(router.currentRoute.value.query.redirect).toBe('/search')
  })
})
