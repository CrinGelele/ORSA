import { apiRequest, setAuthToken } from './client'

export interface User {
  id: number
  username: string
  email: string
  first_name: string
  last_name: string
  registered_at: string
  photo_url: string
}

interface AuthResponse {
  token: string
  user: User
}

export async function registerUser(payload: {
  username: string
  email: string
  password: string
  password_confirm: string
}): Promise<User> {
  const data = await apiRequest<AuthResponse>('/api/auth/register/', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  setAuthToken(data.token)
  return data.user
}

export async function loginUser(payload: {
  login: string
  password: string
}): Promise<User> {
  const data = await apiRequest<AuthResponse>('/api/auth/login/', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  setAuthToken(data.token)
  return data.user
}

export async function fetchCurrentUser(): Promise<User> {
  return apiRequest<User>('/api/auth/me/')
}

export async function logoutUser(): Promise<void> {
  try {
    await apiRequest<void>('/api/auth/logout/', { method: 'POST' })
  } finally {
    setAuthToken(null)
  }
}
