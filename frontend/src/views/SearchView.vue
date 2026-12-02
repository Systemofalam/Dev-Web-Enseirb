<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const query = ref('')
const results = ref([])
const searched = ref(false)
const loading = ref(false)
const error = ref('')
const favoriteKeys = ref(new Set())

function keyOf(film) {
  return `${film.type}-${film.id}`
}

function isFavorite(film) {
  return favoriteKeys.value.has(keyOf(film))
}

async function loadFavorites() {
  if (!auth.isLoggedIn) return
  try {
    const res = await fetch('/api/me/favorites', {
      headers: { Authorization: `Bearer ${auth.accessToken}` },
    })
    if (res.status === 401) {
      auth.logout()        // token invalide : on déconnecte, mais sans rediriger
      return
    }
    if (!res.ok) return    // pas bloquant : la recherche marche quand même
    const favorites = await res.json()
    favoriteKeys.value = new Set(favorites.map((f) => `${f.type}-${f.tmdbId}`))
  } catch {
    // pas bloquant non plus : au pire, les boutons ne sont pas grisés
  }
}

onMounted(loadFavorites)

async function search() {
  const q = query.value.trim()
  if (!q) return

  loading.value = true
  error.value = ''
  try {
    const params = new URLSearchParams({ q })
    const res = await fetch(`/api/media/search?${params}`)
    const data = await res.json().catch(() => null)

    if (!res.ok) {
      throw new Error(data?.error ?? `Erreur ${res.status}`)
    }
    results.value = data
  } catch (e) {
    results.value = []
    error.value = e.message
  } finally {
    loading.value = false
    searched.value = true
  }
}

async function addFavorite(film) {
  error.value = ''
  try {
    const res = await fetch('/api/me/favorites', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auth.accessToken}`,
      },
      body: JSON.stringify({
        tmdbId: film.id,
        type: film.type,
        title: film.title,     // ignoré tant que le back ne le stocke pas
        poster: film.poster,
      }),
    })
    if (res.status === 401) {
      auth.logout()
      router.push({ name: 'auth', query: { redirect: '/search' } })
      return
    }
    if (res.status === 409) {
      film.added = true
      return
    }
    if (!res.ok) {
      const data = await res.json().catch(() => null)
      throw new Error(data?.error ?? `Erreur ${res.status}`)
    }
    film.added = true
  } catch (e) {
    error.value = e.message
  }
}

</script>

<template>
  <h1>Recherche</h1>

  <form class="search-bar" @submit.prevent="search">
    <input v-model="query" placeholder="Titre d'un film ou d'une série" />
    <button type="submit" :disabled="loading">
      {{ loading ? 'Recherche…' : 'Rechercher' }}
    </button>
  </form>

  <p v-if="error" class="error">{{ error }}</p>
  <p v-else-if="searched && !loading && results.length === 0" class="info">Aucun résultat</p>

  <ul class="grid">
    <li v-for="film in results" :key="keyOf(film)" class="card">
      <div class="poster">
        <img v-if="film.poster" :src="film.poster" :alt="film.title" loading="lazy" />
        <span v-else class="no-poster">{{ film.title }}</span>
        <span v-if="film.rating" class="rating">★ {{ film.rating.toFixed(1) }}</span>
      </div>

      <h3 class="title" :title="film.title">{{ film.title }}</h3>
      <p class="meta">
        <span v-if="film.releaseDate">{{ film.releaseDate.slice(0, 4) }} · </span>
        {{ film.type === 'tv' ? 'Série' : 'Film' }}
      </p>

      <button
        v-if="auth.isLoggedIn"
        class="fav-button"
        :disabled="isFavorite(film)"
        @click="addFavorite(film)"
      >
        {{ isFavorite(film) ? 'Dans mes favoris' : '+ Favoris' }}
      </button>
    </li>
  </ul>
</template>

<style scoped>
/* ---- Barre de recherche ---- */
.search-bar {
  display: flex;
  margin-bottom: 2rem;
}

.search-bar input {
  flex: 1;                       /* le champ prend toute la place restante */
}

.info {
  color: var(--text-muted);
}

/* ---- Grille ---- */
.grid {
  list-style: none;              /* retire les puces de la liste */
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 1.5rem;
}

/* ---- Carte ---- */
.card {
  display: flex;
  flex-direction: column;        /* empile affiche, titre, infos, bouton */
  background: var(--surface);
}

.poster {
  position: relative;            /* repère pour placer le badge de note */
  aspect-ratio: 2 / 3;           /* format affiche, identique pour toutes */
  overflow: hidden;              /* cache ce qui dépasse quand l'image zoome */
}

.poster img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;             /* remplit le cadre sans déformer l'image */
  transition: transform 0.2s;
}

.card:hover .poster img {
  transform: scale(1.04);
}

.no-poster {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 1rem;
  text-align: center;
  font-family: var(--font-title);
  font-size: 1.5rem;
  color: var(--text-muted);
}

.rating {
  position: absolute;            /* placé par rapport à .poster */
  top: 0.5rem;
  right: 0.5rem;
  padding: 0.15em 0.5em;
  background: rgba(0, 0, 0, 0.75);
  font-size: 0.85rem;
  font-weight: 600;
}

.title {
  font-size: 1.3rem;
  margin: 0.6rem 0.6rem 0;
  white-space: nowrap;           /* une seule ligne… */
  overflow: hidden;              /* …ce qui dépasse est caché… */
  text-overflow: ellipsis;       /* …et remplacé par « … » */
}

.meta {
  margin: 0 0.6rem 0.6rem;
  font-size: 0.9rem;
  color: var(--text-muted);
}

/* ---- Bouton favori ---- */
.fav-button {
  margin-top: auto;              /* pousse le bouton tout en bas de la carte */
  width: 100%;
}

.fav-button:disabled {
  background: var(--disabled);
  border-color: var(--disabled);
  color: var(--text-muted);
  opacity: 1;                    /* annule le 0.5 global : ici on veut du gris franc */
  cursor: default;
}
</style>