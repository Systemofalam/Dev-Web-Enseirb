// Shared handling of errors returned by the backend.
//
// The backend always answers errors as `{ error: { message, code } }` (see
// backend/src/middlewares/error.middleware.ts). The `code` is mapped to a French message
// for the user; unknown codes fall back to the message sent by the backend.

export const DEFAULT_ERROR_MESSAGE = 'Une erreur est survenue.'
export const NETWORK_ERROR_MESSAGE = 'Impossible de joindre le serveur.'

const MESSAGES_BY_CODE: Record<string, string> = {
  // Auth
  ACCOUNT_ALREADY_EXISTS: 'Un compte existe déjà avec cette adresse email.',
  INVALID_CREDENTIALS: 'Email ou mot de passe incorrect.',
  MISSING_TOKEN: 'Votre session a expiré. Veuillez vous reconnecter.',
  INVALID_TOKEN: 'Votre session a expiré. Veuillez vous reconnecter.',
  // Validation
  VALIDATION_ERROR: 'Certaines informations saisies sont invalides.',
  INVALID_JSON: 'La requête envoyée est invalide.',
  // Resources
  NOT_FOUND: 'Élément introuvable.',
  ROUTE_NOT_FOUND: 'Élément introuvable.',
  FAVORITE_NOT_FOUND: "Ce favori n'existe plus.",
  // Catalogue (TMDB, via le backend)
  TMDB_CONFIG_ERROR: 'Le catalogue est momentanément indisponible.',
  TMDB_AUTH_ERROR: 'Le catalogue est momentanément indisponible.',
  TMDB_UPSTREAM_ERROR: 'Le catalogue est momentanément indisponible.',
  TMDB_INVALID_RESPONSE: 'Le catalogue est momentanément indisponible.',
  // Server
  INTERNAL_ERROR: 'Une erreur interne est survenue. Réessayez dans un instant.',
  CONFLICT: 'Cette ressource existe déjà.',
}

// Error raised by the services, with a message already readable by the user
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export type ApiErrorInfo = {
  message: string
  code?: string
}

// Reads the error body of a non-OK response and returns a message suitable for the user
export async function readApiError(response: Response): Promise<ApiErrorInfo> {
  const data = (await response.json().catch(() => null)) as {
    error?: { message?: string; code?: string }
  } | null

  const code = data?.error?.code
  const message = (code && MESSAGES_BY_CODE[code]) ?? data?.error?.message ?? DEFAULT_ERROR_MESSAGE
  return { message, code }
}

// Message to show for any thrown value. Only ApiError carries a message written for the user;
// other values (programming errors, etc.) get a generic text so no technical detail leaks.
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.message) return error.message
  return DEFAULT_ERROR_MESSAGE
}
