import { ref, computed } from 'vue'
import { defineStore } from 'pinia'

export const useAuthStore = defineStore('auth', () => {
  // au chargement de l'app, on relit ce qui a été sauvegardé
  const accessToken = ref(localStorage.getItem('accessToken'))
  const refreshToken = ref(localStorage.getItem('refreshToken'))

  const isLoggedIn = computed(() => !!accessToken.value)

  function setTokens(access, refresh) {
    accessToken.value = access
    refreshToken.value = refresh
    localStorage.setItem('accessToken', access)
    localStorage.setItem('refreshToken', refresh)
  }

  function logout() {
    accessToken.value = null
    refreshToken.value = null
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
  }

  async function login(email, password) {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const data = await res.json().catch(() => null)

    if (res.status === 401) throw new Error('Email ou mot de passe incorrect')
    if (!res.ok) throw new Error(errorMessage(data, res.status))
    // sécurité : le back est en cours, on vérifie qu'il renvoie bien des tokens
    if (!data?.accessToken) throw new Error('Réponse inattendue du serveur')

    setTokens(data.accessToken, data.refreshToken)
  }

  async function register(email, password) {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const data = await res.json().catch(() => null)

    if (res.status === 409) throw new Error('Cet email est déjà utilisé')
    if (!res.ok) throw new Error(errorMessage(data, res.status))
  }

  return { accessToken, refreshToken, isLoggedIn, login, register, logout }
})

// le back renvoie { error: "..." } aujourd'hui, le sujet suggère { error: { message } }
// → on gère les deux formats
function errorMessage(data, status) {
  const err = data?.error
  if (typeof err === 'string') return err
  return err?.message ?? `Erreur ${status}`
}