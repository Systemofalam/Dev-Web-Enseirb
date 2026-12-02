import { afterEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import { app } from '../index.js'

describe('Recherche de médias', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('refuse une recherche sans mot-clé', async () => {
    const response = await request(app).get('/media/search')

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Paramètre q requis')
  })

  it('renvoie les films et séries au format de l’application', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        results: [
          {
            id: 550,
            media_type: 'movie',
            title: 'Fight Club',
            overview: 'Un film.',
            release_date: '1999-10-15',
            vote_average: 8.4,
            poster_path: '/fight-club.jpg',
          },
          {
            id: 1396,
            media_type: 'tv',
            name: 'Breaking Bad',
            first_air_date: '2008-01-20',
            poster_path: null,
          },
          { id: 1, media_type: 'person', name: 'Acteur' },
        ],
      }),
    }))

    const response = await request(app).get('/media/search?q=media-format-unique')

    expect(response.status).toBe(200)
    expect(response.body).toEqual([
      {
        id: 550,
        type: 'movie',
        title: 'Fight Club',
        overview: 'Un film.',
        releaseDate: '1999-10-15',
        rating: 8.4,
        poster: 'https://image.tmdb.org/t/p/w500/fight-club.jpg',
      },
      {
        id: 1396,
        type: 'tv',
        title: 'Breaking Bad',
        releaseDate: '2008-01-20',
        poster: null,
      },
    ])
  })

  it('réutilise les résultats en cache pour une recherche identique', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ results: [] }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const query = `Cache-Hit-${Date.now()}`
    await request(app).get(`/media/search?q=${query}`)
    const response = await request(app).get(`/media/search?q=${query.toLowerCase()}`)

    expect(response.status).toBe(200)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('récupère de nouveau les résultats après expiration du cache', async () => {
    let currentTime = Date.now()
    vi.spyOn(Date, 'now').mockImplementation(() => currentTime)
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ results: [] }),
    })
    vi.stubGlobal('fetch', fetchMock)
    const query = `cache-expiration-${currentTime}`

    await request(app).get(`/media/search?q=${query}`)
    currentTime += 10 * 60 * 1000 + 1
    await request(app).get(`/media/search?q=${query}`)

    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('retourne une erreur passerelle lorsque TMDB répond par une erreur', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }))

    const response = await request(app).get('/media/search?q=tmdb-error-unique')

    expect(response.status).toBe(502)
    expect(response.body.error).toBe('TMDB a répondu 503')
  })

  it('retourne une erreur serveur si l’appel à TMDB échoue', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Réseau indisponible')))
    vi.spyOn(console, 'error').mockImplementation(() => {})

    const response = await request(app).get('/media/search?q=tmdb-network-error-unique')

    expect(response.status).toBe(500)
    expect(response.body.error).toBe('Erreur lors de la recherche de media')
  })
})
