<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const query = ref('')
const results = ref([])
const searched = ref(false)
const loading = ref(false)
const error = ref('')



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
  <form @submit.prevent="search">
    <input v-model="query" placeholder="Titre d'un film ou d'une série" />
    <button type="submit" :disabled="loading">
      {{ loading ? 'Recherche…' : 'Rechercher' }}
    </button>
  </form>
  <ul>
    <li v-for="film in results" :key="`${film.type}-${film.id}`">
      <img v-if="film.poster" :src="film.poster" :alt="film.title" width="80" />
      {{ film.title }}
      <span v-if="film.releaseDate">({{ film.releaseDate.slice(0, 4) }})</span>
      <span>{{ film.type === 'tv' ? 'Série' : 'Film' }}</span>
      <button v-if="auth.isLoggedIn" :disabled="film.added" @click="addFavorite(film)">
        {{ film.added ? 'Ajouté ✓' : 'Ajouter aux favoris' }}
      </button>
    </li>
  </ul>
  <p v-if="searched && !error && results.length === 0">Aucun résultat</p>
  <p v-if="error" class="error">{{ error }}</p>

</template>

<style scoped>
.error { color: red; }
</style>