import { describe, it, expect } from 'vitest'

import {
  discoverAllMoviesByGenre,
  discoverMovies,
  discoverTv,
  getMovie,
  searchMovies,
} from '../services/catalog'

// Les tests s'exécutent avec VITE_USE_MOCKS=true (cf. .env.test).
// Les fixtures peuvent être remplacées par de vraies réponses TMDB : on ne teste donc pas les titres.
describe('catalog service (mock mode)', () => {
  it('normalizes a movie detail', async () => {
    const movie = await getMovie(550)

    expect(movie).toMatchObject({ tmdbId: 550, type: 'movie', title: 'Fight Club' })
    expect(movie.genres.length).toBeGreaterThan(0)
  })

  it('rejects an unknown movie', async () => {
    await expect(getMovie(1)).rejects.toMatchObject({ status: 404 })
  })

  it('maps movie discover results to the internal model', async () => {
    const page = await discoverMovies()

    expect(page.results.length).toBeGreaterThan(0)
    expect(page.results[0]).toMatchObject({ type: 'movie' })
    expect(typeof page.results[0]?.title).toBe('string')
    expect(page.totalPages).toBeGreaterThan(0)
  })

  it('finds movies by a part of their title', async () => {
    const [first] = (await discoverMovies()).results
    const found = await searchMovies(first!.title.slice(0, 4))

    expect(found.map((item) => item.tmdbId)).toContain(first!.tmdbId)
    expect(found.every((item) => item.type === 'movie')).toBe(true)
  })

  it('finds movies by genre name, ignoring case and accents', async () => {
    const found = await searchMovies('science-fiction')
    const comedy = await searchMovies('COMEDIE')

    expect(found.length).toBeGreaterThan(0)
    expect(found.every((item) => item.genreIds.includes(878))).toBe(true)
    expect(comedy.length).toBeGreaterThan(0)
    expect(comedy.every((item) => item.genreIds.includes(35))).toBe(true)
  })

  it('lists every movie of a genre, not only the discover page', async () => {
    const all = await discoverAllMoviesByGenre(878)
    const fromDiscover = (await discoverMovies()).results.filter((item) =>
      item.genreIds.includes(878),
    )

    expect(all.every((item) => item.genreIds.includes(878))).toBe(true)
    expect(all.length).toBeGreaterThan(fromDiscover.length)
  })

  it('returns nothing for a blank query', async () => {
    expect(await searchMovies('   ')).toEqual([])
  })

  it('maps tv discover results: name becomes title', async () => {
    const page = await discoverTv()

    expect(page.results[0]).toMatchObject({ type: 'tv' })
    expect(typeof page.results[0]?.title).toBe('string')
    expect(page.results[0]?.title.length).toBeGreaterThan(0)
  })
})
