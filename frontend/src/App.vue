<script setup>
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

function logout() {
  auth.logout()
  router.push('/')
}
</script>

<template>
  <nav>
    <RouterLink to="/">Accueil</RouterLink> |
    <RouterLink to="/search">Recherche</RouterLink>
    <template v-if="auth.isLoggedIn">
      | <RouterLink to="/favorites">Favoris</RouterLink>
      | <button @click="logout">Déconnexion</button>
    </template>
    <template v-else>
      | <RouterLink to="/auth">Connexion</RouterLink>
    </template>
  </nav>
  <RouterView />
</template>