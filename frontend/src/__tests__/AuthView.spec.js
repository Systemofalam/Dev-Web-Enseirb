import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import AuthView from '../views/AuthView.vue'

async function mountAuthView() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/auth', name: 'auth', component: AuthView },
      { path: '/search', name: 'search', component: { template: '<h1>Recherche</h1>' } },
      { path: '/favorites', name: 'favorites', component: { template: '<h1>Favoris</h1>' } },
    ],
  })
  await router.push('/auth?redirect=/favorites')
  await router.isReady()
  const wrapper = mount(AuthView, { global: { plugins: [pinia, router] } })

  return { wrapper, router }
}

// Un seul formulaire est visible à la fois : on bascule vers l'inscription
async function showRegisterForm(wrapper) {
  await wrapper.get('.switch .link-button').trigger('click')
  return wrapper.get('form')
}

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }
}

describe('AuthView', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('affiche la connexion par défaut et bascule vers l’inscription', async () => {
    const { wrapper } = await mountAuthView()

    expect(wrapper.findAll('form')).toHaveLength(1)
    expect(wrapper.find('h1').text()).toBe('Connexion')
    expect(wrapper.text()).toContain('Se connecter')

    await showRegisterForm(wrapper)

    expect(wrapper.findAll('form')).toHaveLength(1)
    expect(wrapper.find('h1').text()).toBe('Inscription')
    expect(wrapper.text()).toContain("S'inscrire")
  })

  it('efface l’erreur affichée quand on change de formulaire', async () => {
    const { wrapper } = await mountAuthView()
    vi.stubGlobal('fetch', vi.fn())

    await wrapper.get('form').trigger('submit')
    expect(wrapper.find('.error').exists()).toBe(true)

    await showRegisterForm(wrapper)

    expect(wrapper.find('.error').exists()).toBe(false)
  })

  it('affiche une erreur si les champs de connexion sont vides', async () => {
    const { wrapper } = await mountAuthView()
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    await wrapper.findAll('form')[0].trigger('submit')

    expect(wrapper.find('.error').text()).toBe('Email et mot de passe obligatoires')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('envoie les identifiants, stocke les tokens et redirige après connexion', async () => {
    const { wrapper, router } = await mountAuthView()
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ accessToken: 'access-token', refreshToken: 'refresh-token' }),
    )
    vi.stubGlobal('fetch', fetchMock)
    const loginForm = wrapper.findAll('form')[0]

    await loginForm.find('input[type="email"]').setValue('alice@example.org')
    await loginForm.find('input[type="password"]').setValue('MotDePasse123!')
    await loginForm.trigger('submit')
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledWith('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'alice@example.org', password: 'MotDePasse123!' }),
    })
    expect(localStorage.getItem('accessToken')).toBe('access-token')
    expect(localStorage.getItem('refreshToken')).toBe('refresh-token')
    expect(router.currentRoute.value.path).toBe('/favorites')
  })

  it('affiche le message d’erreur retourné par la connexion', async () => {
    const { wrapper } = await mountAuthView()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      jsonResponse({ error: 'Email ou mot de passe incorrect' }, 401),
    ))
    const loginForm = wrapper.findAll('form')[0]

    await loginForm.find('input[type="email"]').setValue('alice@example.org')
    await loginForm.find('input[type="password"]').setValue('incorrect')
    await loginForm.trigger('submit')
    await flushPromises()

    expect(wrapper.find('.error').text()).toBe('Email ou mot de passe incorrect')
  })

  it('affiche une erreur si les champs d’inscription sont vides', async () => {
    const { wrapper } = await mountAuthView()
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    const registerForm = await showRegisterForm(wrapper)
    await registerForm.trigger('submit')

    expect(wrapper.find('.error').text()).toBe('Email et mot de passe obligatoires')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('refuse un mot de passe d’inscription de moins de 8 caractères', async () => {
    const { wrapper } = await mountAuthView()
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const registerForm = await showRegisterForm(wrapper)

    await registerForm.find('input[type="email"]').setValue('alice@example.org')
    await registerForm.find('input[type="password"]').setValue('court')
    await registerForm.trigger('submit')

    expect(wrapper.find('.error').text()).toBe(
      'Le mot de passe doit faire au moins 8 caractères',
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('inscrit puis connecte l’utilisateur avant de le rediriger', async () => {
    const { wrapper, router } = await mountAuthView()
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse({ id: 1 }, 201))
      .mockResolvedValueOnce(
        jsonResponse({ accessToken: 'access-token', refreshToken: 'refresh-token' }),
      )
    vi.stubGlobal('fetch', fetchMock)
    const registerForm = await showRegisterForm(wrapper)

    await registerForm.find('input[type="email"]').setValue('alice@example.org')
    await registerForm.find('input[type="password"]').setValue('MotDePasse123!')
    await registerForm.trigger('submit')
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock.mock.calls[0][0]).toBe('/api/auth/register')
    expect(fetchMock.mock.calls[1][0]).toBe('/api/auth/login')
    expect(localStorage.getItem('accessToken')).toBe('access-token')
    expect(router.currentRoute.value.path).toBe('/favorites')
  })
})
