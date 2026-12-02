<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import MediaCard from '../components/MediaCard.vue'
import { discoverAllMoviesByGenre, searchMovies, type CatalogItem } from '../services/catalog'
import { useAuthStore } from '../stores/auth'
import { useFavoritesStore } from '../stores/favorites'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const favorites = useFavoritesStore()

const query = ref('')
const submittedQuery = ref('')
const hasSearched = ref(false)
const results = ref<CatalogItem[]>([])
const searchLoading = ref(false)
const searchError = ref<string | null>(null)

const resultCount = computed(() => results.value.length)

// Tri et filtre par favoris (visibles uniquement si connecté)
type SortMode = 'default' | 'favorites-first' | 'favorites-last'
const sortMode = ref<SortMode>('default')
const favoritesOnly = ref(false)

const isFavorite = (item: CatalogItem) => favorites.isFavorite(item.tmdbId, item.type)

// Filtre de genre venant de la fiche film : /search?genre=878&label=Science-Fiction
const genreFilter = computed(() => {
  if (!route.query.genre) return null
  const id = Number(route.query.genre)
  if (!Number.isInteger(id)) return null
  return {
    id,
    label: typeof route.query.label === 'string' ? route.query.label : `Genre ${id}`,
  }
})

const genreResults = ref<CatalogItem[]>([])
const genreLoading = ref(false)
const genreError = ref<string | null>(null)

watch(
  () => genreFilter.value?.id,
  async (genreId) => {
    genreResults.value = []
    genreError.value = null
    if (genreId === undefined) return

    genreLoading.value = true
    try {
      genreResults.value = await discoverAllMoviesByGenre(genreId)
    } catch {
      genreError.value = 'Impossible de charger les films de ce genre.'
    } finally {
      genreLoading.value = false
    }
  },
  { immediate: true },
)

// Numéro de la dernière recherche lancée : une réponse plus ancienne est ignorée
let lastSearchId = 0

// Une recherche remplace le filtre de genre : on quitte donc le mode genre.
async function handleSearch() {
  const trimmed = query.value.trim()
  if (!trimmed) return

  submittedQuery.value = trimmed
  hasSearched.value = true

  if (genreFilter.value) {
    router.push({ name: 'search' })
  }

  const searchId = ++lastSearchId
  searchLoading.value = true
  searchError.value = null
  try {
    const found = await searchMovies(trimmed)
    if (searchId === lastSearchId) results.value = found
  } catch {
    if (searchId === lastSearchId) {
      results.value = []
      searchError.value = 'La recherche a échoué. Réessayez dans un instant.'
    }
  } finally {
    if (searchId === lastSearchId) searchLoading.value = false
  }
}

// Liste affichée : résultats de la recherche ou du genre, filtrés puis triés selon les favoris
const visibleResults = computed(() => {
  const base = genreFilter.value ? genreResults.value : results.value
  if (!auth.isAuthenticated) return base

  const list = favoritesOnly.value ? base.filter(isFavorite) : base
  if (sortMode.value === 'default') return list

  // Rang 0 = favori, 1 = non favori ; l'ordre du tri est stable (les ex æquo gardent leur ordre)
  const rank = (item: CatalogItem) => (isFavorite(item) ? 0 : 1)
  const direction = sortMode.value === 'favorites-first' ? 1 : -1
  return [...list].sort((a, b) => direction * (rank(a) - rank(b)))
})

// Message affiché à la place des résultats (chargement, erreur, aucun résultat), sinon null
const stateMessage = computed<string | null>(() => {
  if (genreFilter.value) {
    if (genreLoading.value) return 'Chargement des films…'
    if (genreError.value) return genreError.value
    if (genreResults.value.length === 0) return 'Aucun film trouvé pour ce genre.'
    return null
  }
  if (!hasSearched.value) return 'Saisissez un titre ou un genre pour commencer la recherche.'
  if (searchLoading.value) return 'Recherche en cours…'
  if (searchError.value) return searchError.value
  if (resultCount.value === 0) return `Aucun résultat pour « ${submittedQuery.value} ».`
  return null
})

const resultLabel = computed(() => {
  const count = visibleResults.value.length
  if (genreFilter.value) return `${count} film${count > 1 ? 's' : ''}`
  return `${count} résultat${count > 1 ? 's' : ''} pour « ${submittedQuery.value} »`
})
</script>

<template>
  <section class="search">
    <header class="search-header">
      <p class="eyebrow">Catalogue</p>
      <h1>Rechercher</h1>
      <p class="subtitle">Trouvez un film par une partie de son titre ou par son genre.</p>
    </header>

    <form class="search-bar" role="search" @submit.prevent="handleSearch">
      <input
        v-model="query"
        type="search"
        placeholder="Titre ou genre (ex. dune, science-fiction)"
        aria-label="Titre ou genre d'un film"
      />
      <button type="submit" class="search-btn" :disabled="!query.trim()">Rechercher</button>
    </form>

    <div v-if="genreFilter" class="genre-banner">
      <p>
        Films du genre <strong>{{ genreFilter.label }}</strong>
      </p>
      <RouterLink to="/search" class="clear-link">Effacer le filtre</RouterLink>
    </div>

    <div v-if="stateMessage" class="state-card">
      <p>{{ stateMessage }}</p>
    </div>

    <template v-else>
      <div v-if="auth.isAuthenticated" class="list-tools">
        <label class="tool-field">
          <span>Trier</span>
          <select v-model="sortMode">
            <option value="default">Ordre par défaut</option>
            <option value="favorites-first">Favoris en premier</option>
            <option value="favorites-last">Favoris en dernier</option>
          </select>
        </label>

        <label class="tool-check">
          <input v-model="favoritesOnly" type="checkbox" />
          Favoris uniquement
        </label>
      </div>

      <p class="result-count">{{ resultLabel }}</p>

      <div v-if="visibleResults.length === 0" class="state-card">
        <p>Aucun favori parmi ces résultats.</p>
        <button type="button" class="clear-btn" @click="favoritesOnly = false">
          Afficher tous les résultats
        </button>
      </div>

      <ul v-else class="results">
        <li v-for="item in visibleResults" :key="`${item.type}-${item.tmdbId}`">
          <MediaCard :item="item" />
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped>
.search {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.search-header h1 {
  margin: 0 0 0.25rem;
  font-size: 2rem;
  line-height: 1.2;
}

.eyebrow {
  margin: 0 0 0.25rem;
  font-size: 0.85rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #4338ca;
  font-weight: 600;
}

.subtitle {
  margin: 0;
  opacity: 0.75;
}

/* Barre de recherche : même esthétique que les cartes de l'accueil */
.search-bar {
  display: flex;
  gap: 0.5rem;
  padding: 0.5rem;
  border: 1px solid #8884;
  border-radius: 16px;
  background: Canvas;
  box-shadow: 0 6px 18px #0001;
  box-sizing: border-box;
}

.search-bar input {
  flex: 1;
  min-width: 0;
  padding: 0.7rem 0.9rem;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: inherit;
  font: inherit;
}

.search-bar input:focus {
  outline: none;
  box-shadow: inset 0 0 0 2px #4338ca;
}

.search-btn {
  padding: 0.7rem 1.2rem;
  border: none;
  border-radius: 10px;
  background: #4338ca;
  color: #fff;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.search-btn:hover:not(:disabled) {
  background: #3730a3;
}

.search-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.genre-banner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin: 0;
}

.genre-banner p {
  margin: 0;
}

.clear-link {
  color: #4338ca;
  font-weight: 600;
}

/* Barre de tri et de filtre au-dessus des résultats */
.list-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem 1.25rem;
}

.tool-field {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.95rem;
}

.tool-field select {
  padding: 0.45rem 0.7rem;
  border: 1px solid #8884;
  border-radius: 10px;
  background: Canvas;
  color: inherit;
  font: inherit;
  font-size: 0.95rem;
}

.tool-field select:focus {
  outline: none;
  box-shadow: inset 0 0 0 2px #4338ca;
}

.tool-check {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.95rem;
  cursor: pointer;
}

.tool-check input {
  accent-color: #4338ca;
}

.clear-btn {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 10px;
  background: #4338ca;
  color: #fff;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.clear-btn:hover {
  background: #3730a3;
}

.state-card {
  border: 1px solid #8884;
  border-radius: 16px;
  background: Canvas;
  box-shadow: 0 6px 18px #0001;
  box-sizing: border-box;
}

.state-card {
  padding: 2rem;
  text-align: center;
  opacity: 0.8;
}

.state-card p {
  margin: 0;
}

.result-count {
  margin: 0;
  font-size: 0.95rem;
  opacity: 0.75;
}

.results {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
  gap: 1rem;
}

.results > li {
  min-width: 0;
}

@media (max-width: 719px) {
  .search-header h1 {
    font-size: 1.6rem;
  }

  .search-bar {
    flex-direction: column;
  }
}
</style>
