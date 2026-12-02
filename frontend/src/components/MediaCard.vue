<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import FavoriteButton from './FavoriteButton.vue'
import { genresOf, posterUrl, type CatalogItem } from '../services/catalog'

const props = defineProps<{ item: CatalogItem }>()

const typeLabel = { movie: 'Film', tv: 'Série' } as const
const genres = computed(() => genresOf(props.item))
</script>

<template>
  <article class="media-card">
    <div class="poster">
      <img
        v-if="posterUrl(item.posterPath)"
        :src="posterUrl(item.posterPath, 'w342') ?? undefined"
        :srcset="`${posterUrl(item.posterPath, 'w185')} 185w, ${posterUrl(item.posterPath, 'w342')} 342w`"
        sizes="18rem"
        :alt="`Affiche de ${item.title}`"
        loading="lazy"
      />
      <span v-else class="poster-placeholder" aria-hidden="true">{{ item.title }}</span>
      <FavoriteButton :item="item" />
    </div>

    <footer class="card-footer">
      <span class="type-badge">{{ typeLabel[item.type] }}</span>
      <span class="card-rating" :aria-label="`Note ${item.rating.toFixed(1)} sur 10`">
        ★ {{ item.rating.toFixed(1) }}
      </span>
    </footer>

    <div class="card-body">
      <!-- Lien étendu : toute la carte mène à la fiche, sauf les genres (au-dessus) -->
      <RouterLink :to="`/${item.type}/${item.tmdbId}`" class="card-title">
        {{ item.title }}
      </RouterLink>

      <ul v-if="genres.length" class="genres" aria-label="Genres">
        <li v-for="genre in genres" :key="genre.id">
          <RouterLink
            :to="{ name: 'search', query: { genre: genre.id, label: genre.name } }"
            class="genre-link"
          >
            {{ genre.name }}
          </RouterLink>
        </li>
      </ul>
    </div>
  </article>
</template>

<style scoped>
.media-card {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  border: 1px solid #8884;
  border-radius: 16px;
  background: Canvas;
  box-shadow: 0 6px 18px #0001;
  box-sizing: border-box;
  transition:
    transform 0.2s ease,
    border-color 0.2s ease;
}

.media-card:hover,
.media-card:focus-within {
  transform: translateY(-3px);
  border-color: #4338ca;
}

/* Boîte à ratio fixe : toutes les affiches ont la même taille */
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

.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.6rem 0.75rem;
  border-bottom: 1px solid #8882;
}

.type-badge {
  padding: 0.1rem 0.5rem;
  border-radius: 999px;
  background: #4338ca22;
  color: #4338ca;
  font-size: 0.75rem;
  font-weight: 600;
}

.card-rating {
  font-size: 0.85rem;
  font-weight: 600;
}

.card-body {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  padding: 0.75rem;
  flex: 1;
}

.card-title {
  font-weight: 600;
  color: inherit;
  text-decoration: none;
}

/* Étend la zone cliquable du titre à toute la carte */
.card-title::after {
  content: '';
  position: absolute;
  inset: 0;
}

.card-title:hover,
.card-title:focus-visible {
  color: #4338ca;
  text-decoration: underline;
}

.card-title:focus-visible {
  outline: none;
}

.genres {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.genre-link {
  position: relative;
  z-index: 1;
  display: inline-block;
  padding: 0.15rem 0.55rem;
  border: 1px solid #4338ca;
  border-radius: 999px;
  color: #4338ca;
  font-size: 0.75rem;
  font-weight: 600;
  text-decoration: none;
}

.genre-link:hover,
.genre-link:focus-visible {
  background: #4338ca;
  color: #fff;
}

@media (prefers-reduced-motion: reduce) {
  .media-card {
    transition: none;
  }
}
</style>
