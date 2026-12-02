<script setup>
import { ref } from 'vue'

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
    const res = await fetch(`/api/movies/search?${params}`)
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

function addFavorite(film) {
  // préparation
  // penser à un futur appel de modal pour gerer le commentaire et la note
  console.log('favori ajouté :', film.title)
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
  <li v-for="film in results" :key="film.id">
    {{ film.title }}
    <span v-if="film.releaseDate">({{ film.releaseDate.slice(0, 4) }})</span>
    <img v-if="film.poster" :src="film.poster" :alt="film.title" width="80" />
    <button @click="addFavorite(film)">Ajouter aux favoris</button>
  </li>
</ul>
<p v-if="searched && !error && results.length === 0">Aucun résultat</p>
<p v-if="error">{{ error }}</p>

</template>
