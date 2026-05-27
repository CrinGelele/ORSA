import { adminApiRequest, setAdminToken } from './adminClient'

export interface AdminSession {
  username: string
}

interface AdminLoginResponse {
  token: string
  username: string
}

export async function adminLogin(
  login: string,
  password: string,
): Promise<AdminSession> {
  const data = await adminApiRequest<AdminLoginResponse>('/api/admin/auth/login/', {
    method: 'POST',
    body: JSON.stringify({ login, password }),
  })
  setAdminToken(data.token)
  return { username: data.username }
}

export async function fetchAdminSession(): Promise<AdminSession> {
  return adminApiRequest<AdminSession>('/api/admin/auth/me/')
}

export async function adminLogout(): Promise<void> {
  try {
    await adminApiRequest<void>('/api/admin/auth/logout/', { method: 'POST' })
  } finally {
    setAdminToken(null)
  }
}
