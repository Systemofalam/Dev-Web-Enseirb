import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'

import ToastContainer from '../components/ToastContainer.vue'
import { ApiError, errorMessage, readApiError } from '../services/api-errors'
import { useToastStore } from '../stores/toast'

describe('toast store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows a toast and dismisses it automatically', () => {
    const toast = useToastStore()
    toast.error('Erreur de test')

    expect(toast.toasts).toHaveLength(1)
    expect(toast.toasts[0]).toMatchObject({ type: 'error', message: 'Erreur de test' })

    vi.runAllTimers()
    expect(toast.toasts).toHaveLength(0)
  })

  it('keeps a toast with a duration of 0 until it is dismissed', () => {
    const toast = useToastStore()
    const id = toast.show('Persistant', 'info', 0)

    vi.runAllTimers()
    expect(toast.toasts).toHaveLength(1)

    toast.dismiss(id)
    expect(toast.toasts).toHaveLength(0)
  })

  it('does not display the same message twice', () => {
    const toast = useToastStore()
    toast.error('Doublon')
    toast.error('Doublon')

    expect(toast.toasts).toHaveLength(1)
  })

  it('keeps only the most recent toasts', () => {
    const toast = useToastStore()
    for (let i = 1; i <= 6; i++) toast.info(`Message ${i}`, 0)

    expect(toast.toasts.map((t) => t.message)).toEqual([
      'Message 3',
      'Message 4',
      'Message 5',
      'Message 6',
    ])
  })

  it('renders error toasts as alerts and removes them when closed', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const toast = useToastStore()
    toast.error('Impossible de charger la fiche.')

    const wrapper = mount(ToastContainer, { global: { plugins: [pinia] } })
    await wrapper.vm.$nextTick()

    expect(wrapper.find('[role="alert"]').text()).toContain('Impossible de charger la fiche.')

    await wrapper.find('.toast-close').trigger('click')
    expect(toast.toasts).toHaveLength(0)
  })
})

describe('api error helpers', () => {
  it('translates a known backend code into a French message', async () => {
    const response = new Response(
      JSON.stringify({ error: { message: 'Invalid credentials', code: 'INVALID_CREDENTIALS' } }),
      { status: 401 },
    )
    await expect(readApiError(response)).resolves.toEqual({
      message: 'Email ou mot de passe incorrect.',
      code: 'INVALID_CREDENTIALS',
    })
  })

  it('falls back to the backend message for an unknown code', async () => {
    const response = new Response(
      JSON.stringify({ error: { message: 'Something new', code: 'SOMETHING_NEW' } }),
      { status: 400 },
    )
    await expect(readApiError(response)).resolves.toMatchObject({ message: 'Something new' })
  })

  it('uses a generic message when the body is not an API error', async () => {
    const response = new Response('<html>502</html>', { status: 502 })
    await expect(readApiError(response)).resolves.toMatchObject({
      message: 'Une erreur est survenue.',
    })
  })

  it('only exposes messages of ApiError to the user', () => {
    expect(errorMessage(new ApiError('Message lisible', 400))).toBe('Message lisible')
    expect(errorMessage(new TypeError('Cannot read properties of undefined'))).toBe(
      'Une erreur est survenue.',
    )
  })
})
