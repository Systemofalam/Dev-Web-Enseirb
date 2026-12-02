<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import MediaCard from '@/components/MediaCard.vue'
import FavoriteModal from '@/components/FavoriteModal.vue'

const auth = useAuthStore()
const router = useRouter()
const favorites = ref([])
const error = ref('')
const loading = ref(true)

// "1 œuvre" / "3 œuvres" : recalculé automatiquement à chaque suppression
const countLabel = computed(() => {
  const n = favorites.value.length
  return `${n} œuvre${n > 1 ? 's' : ''}`
})

// id du favori en attente de confirmation (null = aucun)
const confirmingId = ref(null)
let confirmTimer = null

// favori en cours de modification (null = modale fermée)
const editing = ref(null)
const modalError = ref('')

function openEdit(fav) {
  modalError.value = ''
  editing.value = fav
}

function closeEdit() {
  editing.value = null
}

// appelée par l'événement "submit" de la modale
async function saveEdit({ rating, comment }) {
  const fav = editing.value
  modalError.value = ''
  try {
    const res = await fetch(`/api/me/favorites/${fav.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auth.accessToken}`,
      },
      body: JSON.stringify({ rating, comment }),
    })
    if (res.status === 401) {
      closeEdit()
      return sessionExpired()
    }
    const data = await res.json().catch(() => null)
    if (!res.ok) throw new Error(data?.error ?? `Erreur ${res.status}`)
    // on remplace l'ancien favori par la version renvoyée par le serveur
    favorites.value = favorites.value.map((f) => (f.id === data.id ? data : f))
    closeEdit()
  } catch (e) {
    modalError.value = e.message   // la modale reste ouverte pour réessayer
  }
}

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
  error.value = ''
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

//  1er clic : demande confirmation pendant 3 s — 2e clic : supprime
function askRemove(fav) {
  if (confirmingId.value === fav.id) {
    clearTimeout(confirmTimer)
    confirmingId.value = null
    removeFavorite(fav.id)
    return
  }
  confirmingId.value = fav.id
  clearTimeout(confirmTimer)
  confirmTimer = setTimeout(() => (confirmingId.value = null), 3000)
}

onMounted(loadFavorites)
</script>

<template>
  <div class="page-head">
    <h1>Mes favoris</h1>
    <span v-if="!loading && favorites.length" class="count">{{ countLabel }}</span>
  </div>

  <p v-if="loading" class="info">Chargement…</p>

  <template v-else>
    <p v-if="error" class="error">{{ error }}</p>

    <p v-if="favorites.length === 0 && !error" class="info">
      Aucun favori pour l'instant.
      <RouterLink to="/search">Rechercher une œuvre →</RouterLink>
    </p>

    <ul v-else class="media-grid">
      <MediaCard
        v-for="fav in favorites"
        :key="fav.id"
        :title="fav.title"
        :poster="fav.poster"
        :type="fav.type"
      >
        <!-- slot par défaut : ta note et ton commentaire -->
        <div class="stars" :aria-label="`Note : ${fav.rating} sur 5`">
          <span v-for="n in 5" :key="n" :class="{ on: n <= fav.rating }">★</span>
        </div>
        <p v-if="fav.comment" class="comment" :title="fav.comment">« {{ fav.comment }} »</p>

        <template #actions>
          <button
            class="edit-button"
            @click="openEdit(fav)"
          >
            Modifier
          </button>
          <button
            class="remove-button"
            :class="{ confirming: confirmingId === fav.id }"
            @click="askRemove(fav)"
          >
            {{ confirmingId === fav.id ? 'Confirmer ?' : 'Retirer' }}
          </button>
        </template>
      </MediaCard>
    </ul>
  </template>

  <!-- même modale que la recherche, pré-remplie avec la note et le commentaire actuels -->
  <FavoriteModal
    v-if="editing"
    :film="editing"
    :initial-rating="editing.rating"
    :initial-comment="editing.comment"
    submit-label="Enregistrer"
    :error="modalError"
    @submit="saveEdit"
    @close="closeEdit"
  />
</template>

<style scoped>
.page-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;         /* aligne le compteur sur la ligne de base du titre */
}

.count,
.info {
  color: var(--text-muted);
}

/* ---- Ta note ---- */
.stars {
  margin: 0 0.6rem 0.4rem;
  color: var(--disabled);        /* étoiles éteintes */
  letter-spacing: 0.1em;
}

.stars .on {
  color: var(--accent-text);     /* étoiles allumées, comme dans la modale */
}

/* ---- Ton commentaire : 2 lignes max puis « … » ---- */
.comment {
  margin: 0 0.6rem 0.6rem;
  font-size: 0.9rem;
  font-style: italic;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow: hidden;
}

/* ---- Bouton Retirer : blanc au repos, rouge pour confirmer ---- */
.remove-button {
  background: #fff;
  border-color: #fff;
  color: #000;
}

.remove-button:hover {
  background: #ddd;              /* légèrement grisé au survol */
  border-color: #ddd;
}

.remove-button.confirming {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}
</style>