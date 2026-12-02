<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'

import FavoriteButton from './FavoriteButton.vue'
import { posterUrl, type CatalogItem } from '../services/catalog'

defineProps<{
  title: string
  items: CatalogItem[]
  loading?: boolean
  error?: string | null
}>()

const track = ref<HTMLElement | null>(null)

// Fait défiler d'une "page" de cartes vers la gauche ou la droite
function scrollByPage(direction: 1 | -1) {
  if (!track.value) return
  track.value.scrollBy({ left: direction * track.value.clientWidth * 0.8, behavior: 'smooth' })
}

const typeLabel = { movie: 'Film', tv: 'Série' } as const
</script>

<template>
  <section class="carousel" :aria-label="title">
    <header class="carousel-header">
      <h2>{{ title }}</h2>
      <div class="carousel-controls">
        <button type="button" aria-label="Précédent" @click="scrollByPage(-1)">‹</button>
        <button type="button" aria-label="Suivant" @click="scrollByPage(1)">›</button>
      </div>
    </header>

    <p v-if="loading" class="carousel-state">Chargement…</p>
    <p v-else-if="error" class="carousel-state">{{ error }}</p>

    <ul v-else ref="track" class="carousel-track">
      <li v-for="item in items" :key="`${item.type}-${item.tmdbId}`" class="carousel-item">
        <article class="card">
          <div class="poster">
            <img
              v-if="posterUrl(item.posterPath)"
              :src="posterUrl(item.posterPath, 'w342') ?? undefined"
              :srcset="`${posterUrl(item.posterPath, 'w185')} 185w, ${posterUrl(item.posterPath, 'w342')} 342w`"
              sizes="11rem"
              :alt="`Affiche de ${item.title}`"
              loading="lazy"
            />
            <span v-else class="poster-placeholder" aria-hidden="true">{{ item.title }}</span>
            <!-- Lien sur l'affiche (souris) : le lien du titre reste celui accessible au clavier -->
            <RouterLink
              :to="`/${item.type}/${item.tmdbId}`"
              class="poster-link"
              tabindex="-1"
              aria-hidden="true"
            />
            <FavoriteButton :item="item" />
          </div>
          <RouterLink :to="`/${item.type}/${item.tmdbId}`" class="card-info">
            <span class="type-badge">{{ typeLabel[item.type] }}</span>
            <span class="card-title">{{ item.title }}</span>
            <span class="card-rating">★ {{ item.rating.toFixed(1) }}</span>
          </RouterLink>
        </article>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.carousel {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.carousel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.carousel-header h2 {
  margin: 0;
  font-size: 1.4rem;
  color: #4338ca;
}

.carousel-controls {
  display: flex;
  gap: 0.5rem;
}

.carousel-controls button {
  width: 2.25rem;
  height: 2.25rem;
  border: 1px solid #4338ca;
  border-radius: 50%;
  background: transparent;
  color: #4338ca;
  font-size: 1.2rem;
  line-height: 1;
  cursor: pointer;
}

.carousel-controls button:hover,
.carousel-controls button:focus-visible {
  background: #4338ca;
  color: #fff;
}

.carousel-state {
  margin: 0;
  opacity: 0.75;
}

.carousel-track {
  display: flex;
  gap: 1rem;
  margin: 0;
  padding: 0.25rem 0.25rem 1rem;
  list-style: none;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: thin;
}

/* min-width: 0 empêche un titre long (nowrap) d'élargir la carte : toutes les cartes ont la même largeur */
.carousel-item {
  flex: 0 0 11rem;
  width: 11rem;
  min-width: 0;
  scroll-snap-align: start;
}

.card {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  border: 1px solid #8884;
  border-radius: 16px;
  background: Canvas;
  box-shadow: 0 6px 18px #0001;
  transition:
    transform 0.2s ease,
    border-color 0.2s ease;
}

.card:hover,
.card:focus-within {
  transform: translateY(-3px);
  border-color: #4338ca;
}

/* Boîte à ratio fixe : toutes les affiches ont la même taille, quelle que soit l'image reçue */
.poster {
  position: relative;
  width: 100%;
  aspect-ratio: 2 / 3;
  overflow: hidden;
  background: #8882;
}

.poster img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

/* Le lien de l'affiche couvre toute la vignette, sous le bouton favori */
.poster-link {
  position: absolute;
  inset: 0;
  z-index: 1;
}

.card-info {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.75rem;
  color: inherit;
  text-decoration: none;
}

.card-info:hover .card-title,
.card-info:focus-visible .card-title {
  color: #4338ca;
  text-decoration: underline;
}

.poster-placeholder {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.75rem;
  box-sizing: border-box;
  text-align: center;
  font-weight: 600;
}

.type-badge {
  align-self: flex-start;
  padding: 0.1rem 0.5rem;
  border-radius: 999px;
  background: #4338ca22;
  color: #4338ca;
  font-size: 0.75rem;
  font-weight: 600;
}

.card-title {
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-rating {
  font-size: 0.85rem;
  opacity: 0.75;
}

@media (prefers-reduced-motion: reduce) {
  .carousel-track {
    scroll-behavior: auto;
  }

  .card {
    transition: none;
  }
}
</style>
