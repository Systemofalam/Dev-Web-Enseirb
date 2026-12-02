// Capture des réponses TMDB dans src/mocks/ (à lancer en local, hors bundle).
// Usage : TMDB_API_KEY=<clé v3 ou jeton v4> npm run fetch:tmdb

import { writeFile } from 'node:fs/promises'

const apiKey = process.env.TMDB_API_KEY
if (!apiKey) {
  console.error('TMDB_API_KEY is not set')
  process.exit(1)
}

const BASE = 'https://api.themoviedb.org/3'
const MOCKS_DIR = new URL('../src/mocks/', import.meta.url)
// TMDB refuse les pages > 500 (400 "Invalid page"), même si total_pages est plus grand
const MAX_PAGES = 10

// Clé v3 (32 caractères hexadécimaux) : paramètre api_key ; sinon jeton v4 : en-tête Bearer
const isV3Key = /^[a-f0-9]{32}$/i.test(apiKey)

async function get(path, params = {}) {
  const url = new URL(BASE + path)
  url.searchParams.set('language', 'fr-FR')
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value))
  if (isV3Key) url.searchParams.set('api_key', apiKey)

  const response = await fetch(url, {
    headers: isV3Key ? {} : { Authorization: `Bearer ${apiKey}` },
  })
  if (!response.ok) throw new Error(`TMDB ${path} a répondu ${response.status}`)
  return response.json()
}

async function save(name, data) {
  await writeFile(new URL(name, MOCKS_DIR), JSON.stringify(data, null, 2) + '\n')
  console.log(`écrit : src/mocks/${name}`)
}

async function getAllPages(path, params={}) {
  const allResults = []
  let page = 1
  let totalPages = 1
  do {
    const data = await get(path, { ...params, page })
    allResults.push(...data.results)
    totalPages = Math.min(data.total_pages, MAX_PAGES)
    page++
  } while (page <= totalPages)
  return allResults
}

async function getAll() {
  const total = []
  total.push(...await getAllPages('/movie/popular'))
  total.push(...await getAllPages('/tv/popular'))
  return total
}

await save('movies.json', await getAll())
await save('discover-movie.json', await get('/discover/movie', { page: 1 }))
await save('discover-tv.json', await get('/discover/tv', { page: 1 }))
