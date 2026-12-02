<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const favorites = ref([])
const error = ref('')
const loading = ref(true)

function sessionExpired() {
  auth.logout()
  router.push({ name: 'auth', query: { redirect: '/favorites' } })
}

async function loadFavorites() {
  try {
    const res = await fetch('/api/me/favorites', {
      headers: { Authorization: `Bearer ${auth.accessToken}` },
    })
    if (res.status === 401) return sessionExpired()
    if (!res.ok) throw new Error(`Erreur ${res.status}`)
    favorites.value = await res.json()
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

async function removeFavorite(id) {
  try {
    const res = await fetch(`/api/me/favorites/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${auth.accessToken}` },
    })
    if (res.status === 401) return sessionExpired()
    if (!res.ok && res.status !== 404) throw new Error(`Erreur ${res.status}`)
    favorites.value = favorites.value.filter((f) => f.id !== id)
  } catch (e) {
    error.value = e.message
  }
}

onMounted(loadFavorites)
</script>

<template>
  <h1>Mes favoris</h1>
  <p v-if="loading">Chargement…</p>
  <p v-else-if="error" class="error">{{ error }}</p>
  <p v-else-if="favorites.length === 0">Aucun favori pour l'instant.</p>
  <ul v-else>
    <li v-for="fav in favorites" :key="fav.id">
      <img v-if="fav.poster" :src="fav.poster" :alt="fav.title" width="80" />
      {{ fav.title ?? `Œuvre n°${fav.tmdbId}` }}
      ({{ fav.type === 'tv' ? 'Série' : 'Film' }})
      <span v-if="fav.rating">{{ fav.rating }}/5</span>
      <span v-if="fav.comment">« {{ fav.comment }} »</span>
      <button @click="removeFavorite(fav.id)">Supprimer</button>
    </li>
  </ul>
</template>

<style scoped>
.error { color: red; }
</style>