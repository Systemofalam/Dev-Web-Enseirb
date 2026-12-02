// Appels HTTP vers les endpoints d'authentification du backend (cf. ProjetWeb.md §7.3).
//
// Le backend convertit les clés JSON en snake_case (caseConverter) : la réponse de login
// contient donc `token` et `refresh_token`. Les erreurs suivent le format
// `{ error: { message, code } }`.

const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '')

export type Tokens = {
  accessToken: string
  refreshToken: string
}

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
  ) {
    super(message)
    this.name = 'AuthError'
  }
}

// Messages affichés à l'utilisateur, par code d'erreur renvoyé par l'API
const MESSAGES_BY_CODE: Record<string, string> = {
  ACCOUNT_ALREADY_EXISTS: 'Un compte existe déjà avec cette adresse email.',
  INVALID_CREDENTIALS: 'Email ou mot de passe incorrect.',
}

async function postJson<T>(path: string, body: unknown): Promise<T | null> {
  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new AuthError('Impossible de joindre le serveur.', 0)
  }

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as {
      error?: { message?: string; code?: string }
    } | null
    const code = data?.error?.code
    const message =
      (code && MESSAGES_BY_CODE[code]) ?? data?.error?.message ?? 'Une erreur est survenue.'
    throw new AuthError(message, response.status, code)
  }

  return response.status === 204 ? null : ((await response.json()) as T)
}

// POST /auth/register : crée le compte (201, sans tokens)
export async function registerAccount(
  email: string,
  password: string,
  confirmPassword: string,
): Promise<void> {
  await postJson('/auth/register', { email, password, confirmPassword })
}

// POST /auth/login : renvoie les tokens (200)
export async function loginAccount(email: string, password: string): Promise<Tokens> {
  const data = await postJson<{ token: string; refresh_token: string }>('/auth/login', {
    email,
    password,
  })
  if (!data) throw new AuthError('Réponse inattendue du serveur.', 500)
  return { accessToken: data.token, refreshToken: data.refresh_token }
}
