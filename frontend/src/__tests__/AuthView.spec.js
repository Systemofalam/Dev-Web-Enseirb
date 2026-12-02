import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import AuthView from '../views/AuthView.vue'

describe('AuthView', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('affiche les formulaires de connexion et d’inscription', () => {
    const wrapper = mount(AuthView)

    expect(wrapper.findAll('form')).toHaveLength(2)
    expect(wrapper.text()).toContain('Se connecter')
    expect(wrapper.text()).toContain("S'inscrire")
  })

  it('affiche une erreur si les champs de connexion sont vides', async () => {
    const wrapper = mount(AuthView)

    await wrapper.findAll('form')[0].trigger('submit')

    expect(wrapper.find('.error').text()).toBe('Email et mot de passe obligatoires')
  })

  it('soumet les identifiants de connexion remplis', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    const wrapper = mount(AuthView)
    const forms = wrapper.findAll('form')

    await forms[0].find('input[type="email"]').setValue('alice@example.org')
    await forms[0].find('input[type="password"]').setValue('password123')
    await forms[0].trigger('submit')

    expect(log).toHaveBeenCalledWith('login', 'alice@example.org', 'password123')
    expect(wrapper.find('.error').exists()).toBe(false)
  })

  it('affiche une erreur si les champs d’inscription sont vides', async () => {
    const wrapper = mount(AuthView)

    await wrapper.findAll('form')[1].trigger('submit')

    expect(wrapper.findAll('.error')[0].text()).toBe('Email et mot de passe obligatoires')
  })

  it('refuse un mot de passe d’inscription de moins de 8 caractères', async () => {
    const wrapper = mount(AuthView)
    const registerForm = wrapper.findAll('form')[1]

    await registerForm.find('input[type="email"]').setValue('alice@example.org')
    await registerForm.find('input[type="password"]').setValue('court')
    await registerForm.trigger('submit')

    expect(wrapper.find('.error').text()).toBe(
      'Le mot de passe doit faire au moins 8 caractères',
    )
  })

  it('soumet une inscription avec un mot de passe valide', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    const wrapper = mount(AuthView)
    const registerForm = wrapper.findAll('form')[1]

    await registerForm.find('input[type="email"]').setValue('alice@example.org')
    await registerForm.find('input[type="password"]').setValue('password123')
    await registerForm.trigger('submit')

    expect(log).toHaveBeenCalledWith('register', 'alice@example.org')
    expect(wrapper.find('.error').exists()).toBe(false)
  })
})
