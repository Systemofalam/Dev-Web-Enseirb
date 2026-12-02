<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

// Certaines pages (connexion / inscription) occupent tout l'écran, sans la largeur limitée du conteneur
const route = useRoute()
const isFullBleed = computed(() => route.meta.fullBleed === true)
</script>

<template>
  <div class="app-shell" :class="{ 'app-shell--full': isFullBleed }">
    <header class="site-header">
      <RouterLink to="/" class="brand">SeenFlix</RouterLink>

      <nav class="site-nav">
        <RouterLink to="/search">Rechercher</RouterLink>
        <RouterLink to="/favorites">Mes favoris</RouterLink>
        <RouterLink to="/profile">Profil</RouterLink>
        <RouterLink to="/login">Connexion</RouterLink>
        <RouterLink to="/register">Inscription</RouterLink>
      </nav>
    </header>

    <main class="page" :class="{ 'page--full': isFullBleed }">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.app-shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

/* Pages pleine largeur : exactement la hauteur de l'écran, sans scroll de page */
.app-shell--full {
  height: 100vh;
  min-height: 0;
}

.site-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 16px;
  border-bottom: 1px solid #8884;
}

.brand {
  font-weight: 700;
  font-size: 1.25rem;
  letter-spacing: 0.02em;
  text-decoration: none;
}

.site-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
}

/* Liens du menu : pastilles discrètes, survol et page active bien identifiables */
.site-nav a {
  padding: 0.4rem 0.85rem;
  border-radius: 999px;
  color: inherit;
  text-decoration: none;
  font-weight: 500;
  opacity: 0.75;
  transition:
    background-color 0.15s ease,
    opacity 0.15s ease,
    color 0.15s ease;
}

.site-nav a:hover {
  opacity: 1;
  background-color: #8882;
}

.site-nav a:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}

.site-nav a.router-link-active {
  opacity: 1;
  font-weight: 700;
  background-color: #8883;
}

.page {
  width: 100%;
  box-sizing: border-box;
  padding: 1rem 16px;
  max-width: 80rem;
  margin: 0 auto;
}

/* Pleine largeur : on retire la limite de 80rem et le padding du conteneur */
.page--full {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  max-width: none;
  padding: 0;
  overflow: hidden;
}

.empty {
  opacity: 0.7;
}
</style>
