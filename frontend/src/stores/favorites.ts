import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import type { CatalogItem, MediaType } from '../services/catalog'
import { errorMessage, ApiError } from '../services/api-errors'
import {
  createFavorite,
  deleteFavorite,
  fetchFavorites,
  type FavoriteEntry,
} from '../services/favorites'
import { useAuthStore } from './auth'
import { useToastStore } from './toast'

// Clé d'un titre dans la liste des favoris (un film et une série peuvent avoir le même id TMDB)
const keyOf = (tmdbId: number, type: MediaType) => `${type}:${tmdbId}`

// Favoris de l'utilisateur connecté. Chargés à la connexion, vidés à la déconnexion (cf. App.vue).
export const useFavoritesStore = defineStore('favorites', () => {
  const auth = useAuthStore()
  const toast = useToastStore()

  const entries = ref<FavoriteEntry[]>([])
  const loading = ref(false)
  const loadError = ref<string | null>(null)
  // Titres dont une requête d'ajout ou de suppression est en cours (évite les doubles clics)
  const pending = ref<Set<string>>(new Set())

  const count = computed(() => entries.value.length)
  const favoriteKeys = computed(
    () => new Set(entries.value.map((entry) => keyOf(entry.tmdbId, entry.type))),
  )

  function isFavorite(tmdbId: number, type: MediaType): boolean {
    return favoriteKeys.value.has(keyOf(tmdbId, type))
  }

  function isPending(tmdbId: number, type: MediaType): boolean {
    return pending.value.has(keyOf(tmdbId, type))
  }

  function token(): string {
    if (!auth.accessToken) {
      throw new ApiError('Votre session a expiré. Veuillez vous reconnecter.', 401, 'MISSING_TOKEN')
    }
    return auth.accessToken
  }

  function clear() {
    entries.value = []
    loadError.value = null
    loading.value = false
  }

  // GET /me/favorites (ou vide la liste si l'utilisateur n'est pas connecté)
  async function load() {
    if (!auth.isAuthenticated) return clear()

    loading.value = true
    loadError.value = null
    try {
      entries.value = await fetchFavorites(token())
    } catch (error) {
      loadError.value = errorMessage(error)
    } finally {
      loading.value = false
    }
  }

  // Retire un favori déjà connu (par son identifiant de favori)
  async function removeEntry(entry: FavoriteEntry, title: string) {
    const key = keyOf(entry.tmdbId, entry.type)
    if (pending.value.has(key)) return

    pending.value.add(key)
    try {
      await deleteFavorite(token(), entry.id)
      entries.value = entries.value.filter((current) => current.id !== entry.id)
      toast.success(`« ${title} » a été retiré de vos favoris.`)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      pending.value.delete(key)
    }
  }

  // Ajoute ou retire un titre selon son état actuel, avec un message de confirmation
  async function toggle(item: CatalogItem) {
    const existing = entries.value.find(
      (entry) => entry.tmdbId === item.tmdbId && entry.type === item.type,
    )
    if (existing) return removeEntry(existing, item.title)

    const key = keyOf(item.tmdbId, item.type)
    if (pending.value.has(key)) return

    pending.value.add(key)
    try {
      const created = await createFavorite(token(), item.tmdbId, item.type)
      entries.value = [created, ...entries.value]
      toast.success(`« ${item.title} » a été ajouté à vos favoris.`)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      pending.value.delete(key)
    }
  }

  return {
    entries,
    count,
    loading,
    loadError,
    isFavorite,
    isPending,
    load,
    clear,
    toggle,
    removeEntry,
  }
})
