const API_BASE = import.meta.env.VITE_API_URL ?? ''

export class ApiError extends Error {
  status: number
  details?: Record<string, string[] | string>

  constructor(
    message: string,
    status: number,
    details?: Record<string, string[] | string>,
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

function getAuthToken(): string | null {
  return localStorage.getItem('orsa_token')
}

export function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem('orsa_token', token)
  } else {
    localStorage.removeItem('orsa_token')
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getAuthToken()
  const headers = new Headers(options.headers)

  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json')
  }
  if (token) {
    headers.set('Authorization', `Token ${token}`)
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  if (response.status === 204) {
    return undefined as T
  }

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    const message =
      typeof data.detail === 'string'
        ? data.detail
        : extractFirstError(data) ?? 'Ошибка запроса'
    throw new ApiError(message, response.status, data)
  }

  return data as T
}

export async function apiFormRequest<T>(
  path: string,
  formData: FormData,
  method: 'PATCH' | 'POST' = 'PATCH',
): Promise<T> {
  const token = getAuthToken()
  const headers = new Headers()
  if (token) {
    headers.set('Authorization', `Token ${token}`)
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: formData,
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    const message =
      typeof data.detail === 'string'
        ? data.detail
        : extractFirstError(data) ?? 'Ошибка запроса'
    throw new ApiError(message, response.status, data)
  }

  return data as T
}

function extractFirstError(data: Record<string, unknown>): string | undefined {
  if (typeof data.photo === 'string') return data.photo
  if (Array.isArray(data.photo) && typeof data.photo[0] === 'string') {
    return data.photo[0]
  }
  for (const value of Object.values(data)) {
    if (typeof value === 'string') return value
    if (Array.isArray(value) && typeof value[0] === 'string') return value[0]
    if (typeof value === 'object' && value !== null) {
      const nested = extractFirstError(value as Record<string, unknown>)
      if (nested) return nested
    }
  }
  return undefined
}
