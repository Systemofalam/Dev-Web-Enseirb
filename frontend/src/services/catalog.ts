// Accès aux données du catalogue (TMDB).
//
// - Mode mock (VITE_USE_MOCKS=true) : lit les fixtures versionnées dans src/mocks/.
// - Sinon : appelle le backend (proxy TMDB, cf. TODO 5.3), qui renvoie les réponses TMDB telles quelles.
//
// Les vues ne doivent jamais appeler TMDB directement : la clé API ne doit pas être dans le bundle.

export type MediaType = 'movie' | 'tv'

// Modèle interne, identique quel que soit le média (film ou série)
export type CatalogItem = {
  tmdbId: number
  type: MediaType
  title: string
  overview: string
  posterPath: string | null
  releaseDate: string | null
  rating: number
  voteCount: number
  genreIds: number[]
}

export type Genre = { id: number; name: string }

export type MovieDetail = CatalogItem & {
  runtime: number | null
  genres: Genre[]
}

export type CatalogPage = {
  page: number
  totalPages: number
  totalResults: number
  results: CatalogItem[]
}

// Formes brutes renvoyées par TMDB (uniquement les champs utilisés)
type TmdbMovieListItem = {
  id: number
  title: string
  overview: string
  poster_path: string | null
  release_date: string | null
  vote_average: number
  vote_count: number
  genre_ids?: number[]
}

type TmdbTvListItem = {
  id: number
  name: string
  overview: string
  poster_path: string | null
  first_air_date: string | null
  vote_average: number
  vote_count: number
  genre_ids?: number[]
}

type TmdbMovieDetail = Omit<TmdbMovieListItem, 'genre_ids'> & {
  runtime: number | null
  genres: Genre[]
}

type TmdbTvDetail = Omit<TmdbTvListItem, 'genre_ids'> & {
  genres: Genre[]
}

type TmdbPage<T> = {
  page: number
  total_pages: number
  total_results: number
  results: T[]
}

export type PosterSize = 'w185' | 'w342' | 'w500' | 'w780'

// URL d'affichage d'une affiche TMDB (null si l'API n'en fournit pas)
export function posterUrl(posterPath: string | null, size: PosterSize = 'w342'): string | null {
  return posterPath ? `https://image.tmdb.org/t/p/${size}${posterPath}` : null
}

export class CatalogError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message)
    this.name = 'CatalogError'
  }
}

const USE_MOCKS = import.meta.env.VITE_USE_MOCKS === 'true'
const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '')

// --- Normalisation : forme TMDB -> modèle interne ---

function movieToItem(raw: TmdbMovieListItem): CatalogItem {
  return {
    tmdbId: raw.id,
    type: 'movie',
    title: raw.title,
    overview: raw.overview,
    posterPath: raw.poster_path,
    releaseDate: raw.release_date,
    rating: raw.vote_average,
    voteCount: raw.vote_count,
    genreIds: raw.genre_ids ?? [],
  }
}

function tvToItem(raw: TmdbTvListItem): CatalogItem {
  return {
    tmdbId: raw.id,
    type: 'tv',
    title: raw.name,
    overview: raw.overview,
    posterPath: raw.poster_path,
    releaseDate: raw.first_air_date,
    rating: raw.vote_average,
    voteCount: raw.vote_count,
    genreIds: raw.genre_ids ?? [],
  }
}

function toPage<T>(raw: TmdbPage<T>, map: (item: T) => CatalogItem): CatalogPage {
  return {
    page: raw.page,
    totalPages: raw.total_pages,
    totalResults: raw.total_results,
    results: raw.results.map(map),
  }
}

function toMovieDetail(raw: TmdbMovieDetail): MovieDetail {
  return {
    ...movieToItem(raw),
    genreIds: raw.genres.map((g) => g.id),
    runtime: raw.runtime,
    genres: raw.genres,
  }
}

// --- Source des données : mock ou backend ---

async function loadMock<T>(loader: () => Promise<{ default: unknown }>): Promise<T> {
  const module = await loader()
  return module.default as T
}

// Tous les films des fixtures (movies.json mêle films et séries : on ne garde que les films)
async function loadMockMovies(): Promise<TmdbMovieListItem[]> {
  const list = await loadMock<(TmdbMovieListItem | TmdbTvListItem)[]>(
    () => import('../mocks/movies.json'),
  )
  return list.filter((item): item is TmdbMovieListItem => 'title' in item)
}

// Noms des genres de films TMDB (liste fixe côté TMDB). Sert au mock, qui ne fournit que des ids.
export const MOVIE_GENRES: Genre[] = [
  { id: 28, name: 'Action' },
  { id: 12, name: 'Aventure' },
  { id: 16, name: 'Animation' },
  { id: 35, name: 'Comédie' },
  { id: 80, name: 'Crime' },
  { id: 99, name: 'Documentaire' },
  { id: 18, name: 'Drame' },
  { id: 10751, name: 'Familial' },
  { id: 14, name: 'Fantastique' },
  { id: 36, name: 'Histoire' },
  { id: 27, name: 'Horreur' },
  { id: 10402, name: 'Musique' },
  { id: 9648, name: 'Mystère' },
  { id: 10749, name: 'Romance' },
  { id: 878, name: 'Science-Fiction' },
  { id: 10770, name: 'Téléfilm' },
  { id: 53, name: 'Thriller' },
  { id: 10752, name: 'Guerre' },
  { id: 37, name: 'Western' },
]

// Noms des genres de séries TMDB (distincts de ceux des films, ex. 10759 « Action & Aventure »).
export const TV_GENRES: Genre[] = [
  { id: 10759, name: 'Action & Aventure' },
  { id: 16, name: 'Animation' },
  { id: 35, name: 'Comédie' },
  { id: 80, name: 'Crime' },
  { id: 99, name: 'Documentaire' },
  { id: 18, name: 'Drame' },
  { id: 10751, name: 'Familial' },
  { id: 10762, name: 'Enfants' },
  { id: 9648, name: 'Mystère' },
  { id: 10763, name: 'Actualités' },
  { id: 10764, name: 'Télé-réalité' },
  { id: 10765, name: 'Science-Fiction & Fantastique' },
  { id: 10766, name: 'Feuilleton' },
  { id: 10767, name: 'Talk-show' },
  { id: 10768, name: 'Guerre & Politique' },
  { id: 37, name: 'Western' },
]

// Genres d'un élément de liste, résolus en noms (les ids inconnus sont ignorés)
export function genresOf(item: CatalogItem): Genre[] {
  const known = item.type === 'movie' ? MOVIE_GENRES : TV_GENRES
  return item.genreIds
    .map((id) => known.find((g) => g.id === id))
    .filter((g): g is Genre => g !== undefined)
}

// Mock : movies.json est une liste mêlant films et séries (sans durée).
// On y cherche le film demandé ; les genres sont dérivés de genre_ids.
async function getMockMovie(tmdbId: number): Promise<MovieDetail> {
  const list = await loadMock<(TmdbMovieListItem | TmdbTvListItem)[]>(
    () => import('../mocks/movies.json'),
  )
  const raw = list.find((item): item is TmdbMovieListItem => 'title' in item && item.id === tmdbId)
  if (!raw) throw new CatalogError('Film introuvable (mock)', 404)
  const genres = (raw.genre_ids ?? []).flatMap((id) => MOVIE_GENRES.filter((g) => g.id === id))
  return {
    ...movieToItem(raw),
    runtime: null,
    genres,
  }
}

async function fetchJson<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const query = new URLSearchParams(params).toString()
  const url = `${API_URL}${path}${query ? `?${query}` : ''}`

  const response = await fetch(url)
  if (!response.ok) {
    throw new CatalogError(`Requête échouée : ${response.status}`, response.status)
  }
  return (await response.json()) as T
}

// --- API publique du catalogue ---

export async function getMovie(tmdbId: number): Promise<MovieDetail> {
  if (USE_MOCKS) return getMockMovie(tmdbId)
  return toMovieDetail(await fetchJson<TmdbMovieDetail>(`/movies/movie/${tmdbId}`))
}

function tvDetailToItem(raw: TmdbTvDetail): CatalogItem {
  return tvToItem({ ...raw, genre_ids: raw.genres.map((g) => g.id) })
}

async function getMockTv(tmdbId: number): Promise<CatalogItem> {
  const list = await loadMock<(TmdbMovieListItem | TmdbTvListItem)[]>(
    () => import('../mocks/movies.json'),
  )
  const raw = list.find((item): item is TmdbTvListItem => 'name' in item && item.id === tmdbId)
  if (!raw) throw new CatalogError('Série introuvable (mock)', 404)
  return tvToItem(raw)
}

// Élément du catalogue (film ou série) à partir de son identifiant TMDB : utilisé par les favoris
export async function getCatalogItem(type: MediaType, tmdbId: number): Promise<CatalogItem> {
  if (type === 'movie') return getMovie(tmdbId)
  if (USE_MOCKS) return getMockTv(tmdbId)
  return tvDetailToItem(await fetchJson<TmdbTvDetail>(`/movies/tv/${tmdbId}`))
}

export async function discoverMovies(page = 1): Promise<CatalogPage> {
  if (USE_MOCKS) {
    const raw = await loadMock<TmdbPage<TmdbMovieListItem>>(
      () => import('../mocks/discover-movie.json'),
    )
    return toPage(raw, movieToItem)
  }
  const raw = await fetchJson<TmdbPage<TmdbMovieListItem>>('/discover/movie', {
    page: String(page),
  })
  return toPage(raw, movieToItem)
}

// Films d'un genre donné (utilisé par la page Recherche ouverte depuis une carte de genre)
export async function discoverMoviesByGenre(genreId: number, page = 1): Promise<CatalogPage> {
  if (USE_MOCKS) {
    const movies = await loadMockMovies()
    const results = movies.filter((item) => item.genre_ids?.includes(genreId))
    return toPage({ page: 1, total_pages: 1, total_results: results.length, results }, movieToItem)
  }
  const raw = await fetchJson<TmdbPage<TmdbMovieListItem>>('/discover/movie', {
    page: String(page),
    with_genres: String(genreId),
  })
  return toPage(raw, movieToItem)
}

// TMDB ne permet pas de paginer au-delà de 500 pages
const TMDB_MAX_PAGES = 500
// Nombre de pages demandées en parallèle, pour ne pas saturer le backend ni le quota TMDB
const PAGE_BATCH_SIZE = 10

// Tous les films d'un genre, toutes pages confondues (et pas seulement la première page de discover)
export async function discoverAllMoviesByGenre(genreId: number): Promise<CatalogItem[]> {
  const first = await discoverMoviesByGenre(genreId, 1)
  const lastPage = Math.min(first.totalPages, TMDB_MAX_PAGES)

  const items = [...first.results]
  for (let start = 2; start <= lastPage; start += PAGE_BATCH_SIZE) {
    const pages = Array.from(
      { length: Math.min(PAGE_BATCH_SIZE, lastPage - start + 1) },
      (_, i) => start + i,
    )
    const batch = await Promise.all(pages.map((page) => discoverMoviesByGenre(genreId, page)))
    for (const result of batch) items.push(...result.results)
  }
  return items
}

export async function discoverTv(page = 1): Promise<CatalogPage> {
  if (USE_MOCKS) {
    const raw = await loadMock<TmdbPage<TmdbTvListItem>>(() => import('../mocks/discover-tv.json'))
    return toPage(raw, tvToItem)
  }
  const raw = await fetchJson<TmdbPage<TmdbTvListItem>>('/discover/tv', { page: String(page) })
  return toPage(raw, tvToItem)
}

// --- Recherche de films (titre ou genre) ---

// Minuscules et sans accents, pour que « comedie » trouve « Comédie »
function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
}

// Genres de films dont le nom contient le texte saisi (ex. « scie » -> Science-Fiction)
export function matchingMovieGenres(query: string): Genre[] {
  const q = normalizeText(query)
  if (!q) return []
  return MOVIE_GENRES.filter((genre) => normalizeText(genre.name).includes(q))
}

// Résultat de /movies/search : réponse « multi » de TMDB (films, séries, personnes)
type TmdbSearchItem = TmdbMovieListItem & { media_type?: string }

// Films dont le titre contient le texte saisi, OU qui appartiennent à un genre dont le nom correspond.
// Seuls les films sont renvoyés. Les titres priment, puis les films trouvés par genre.
export async function searchMovies(query: string): Promise<CatalogItem[]> {
  const trimmed = query.trim()
  const q = normalizeText(trimmed)
  if (!q) return []

  const genreIds = matchingMovieGenres(q).map((genre) => genre.id)

  const found = USE_MOCKS
    ? await searchMockMovies(q, genreIds)
    : await searchRemoteMovies(trimmed, genreIds)

  // Dédoublonnage par identifiant, en gardant l'ordre (titres d'abord)
  const unique = new Map<number, CatalogItem>()
  for (const item of found) {
    if (!unique.has(item.tmdbId)) unique.set(item.tmdbId, item)
  }
  return [...unique.values()]
}

async function searchMockMovies(q: string, genreIds: number[]): Promise<CatalogItem[]> {
  const movies = await loadMockMovies()

  const byTitle = movies.filter((raw) => normalizeText(raw.title).includes(q))
  const byGenre = movies.filter(
    (raw) => !byTitle.includes(raw) && (raw.genre_ids ?? []).some((id) => genreIds.includes(id)),
  )
  return [...byTitle, ...byGenre].map(movieToItem)
}

async function searchRemoteMovies(query: string, genreIds: number[]): Promise<CatalogItem[]> {
  const [titles, genreItems] = await Promise.all([
    fetchJson<TmdbPage<TmdbSearchItem>>('/movies/search', { q: query }),
    Promise.all(genreIds.map((id) => discoverAllMoviesByGenre(id))),
  ])

  const byTitle = titles.results
    .filter((raw) => raw.media_type === 'movie')
    .map((raw) => movieToItem(raw))
  return [...byTitle, ...genreItems.flat()]
}
