<script setup lang="ts">
import { computed } from 'vue'

import type { CatalogItem } from '../services/catalog'
import { useAuthStore } from '../stores/auth'
import { useFavoritesStore } from '../stores/favorites'

// Étoile posée dans le coin bas-droit de l'affiche. Visible uniquement si l'utilisateur est connecté.
// Le parent doit être positionné (position: relative) : le bouton est en absolu par rapport à lui.
const props = defineProps<{ item: CatalogItem }>()

const auth = useAuthStore()
const favorites = useFavoritesStore()

const active = computed(() => favorites.isFavorite(props.item.tmdbId, props.item.type))
const busy = computed(() => favorites.isPending(props.item.tmdbId, props.item.type))
const label = computed(() =>
  active.value
    ? `Retirer « ${props.item.title} » des favoris`
    : `Ajouter « ${props.item.title} » aux favoris`,
)
</script>

<template>
  <button
    v-if="auth.isAuthenticated"
    type="button"
    class="favorite-button"
    :class="{ 'favorite-button--active': active }"
    :aria-label="label"
    :aria-pressed="active"
    :title="label"
    :disabled="busy"
    @click.stop.prevent="favorites.toggle(item)"
  >
    <span aria-hidden="true">{{ active ? '★' : '☆' }}</span>
  </button>
</template>

<style scoped>
.favorite-button {
  position: absolute;
  right: 0.5rem;
  bottom: 0.5rem;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: #0008;
  color: #fff;
  font-size: 1.2rem;
  line-height: 1;
  cursor: pointer;
  transition:
    transform 0.15s ease,
    background-color 0.15s ease,
    color 0.15s ease;
}

.favorite-button:hover,
.favorite-button:focus-visible {
  background: #000c;
  transform: scale(1.1);
}

.favorite-button:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}

.favorite-button--active {
  color: #facc15;
}

.favorite-button:disabled {
  opacity: 0.6;
  cursor: progress;
}

@media (prefers-reduced-motion: reduce) {
  .favorite-button {
    transition: none;
  }
}
</style>
