import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { errorMessage } from './services/api-errors'
import { useToastStore } from './stores/toast'
import './assets/main.css'

const app = createApp(App)

app.use(createPinia())
app.use(router)

// Erreur non gérée pendant le rendu ou dans un gestionnaire d'événement : on l'affiche en toast
app.config.errorHandler = (error) => {
  console.error(error)
  useToastStore().error(errorMessage(error))
}

app.mount('#app')
