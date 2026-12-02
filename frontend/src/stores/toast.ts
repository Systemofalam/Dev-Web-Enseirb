import { defineStore } from 'pinia'
import { ref } from 'vue'

// Global notifications ("toasts"), displayed by ToastContainer.vue
export type ToastType = 'success' | 'error' | 'info'

export type Toast = {
  id: number
  type: ToastType
  message: string
}

const DEFAULT_DURATION = 5000
const ERROR_DURATION = 7000
// Avoids flooding the screen when many requests fail at once
const MAX_TOASTS = 4

let nextId = 0

export const useToastStore = defineStore('toast', () => {
  const toasts = ref<Toast[]>([])
  const timers = new Map<number, ReturnType<typeof setTimeout>>()

  function dismiss(id: number) {
    clearTimeout(timers.get(id))
    timers.delete(id)
    toasts.value = toasts.value.filter((toast) => toast.id !== id)
  }

  // Shows a message. A duration of 0 keeps the toast until the user closes it.
  function show(message: string, type: ToastType = 'info', duration = DEFAULT_DURATION): number {
    // The same message already on screen is not displayed twice
    const existing = toasts.value.find((t) => t.message === message && t.type === type)
    if (existing) return existing.id

    const id = ++nextId
    toasts.value = [...toasts.value, { id, type, message }].slice(-MAX_TOASTS)
    // Drop the timers of the toasts that were pushed out of the list
    for (const timerId of timers.keys()) {
      if (!toasts.value.some((toast) => toast.id === timerId)) dismiss(timerId)
    }

    if (duration > 0)
      timers.set(
        id,
        setTimeout(() => dismiss(id), duration),
      )
    return id
  }

  const success = (message: string, duration?: number) => show(message, 'success', duration)
  const info = (message: string, duration?: number) => show(message, 'info', duration)
  const error = (message: string, duration = ERROR_DURATION) => show(message, 'error', duration)

  return { toasts, show, success, info, error, dismiss }
})
