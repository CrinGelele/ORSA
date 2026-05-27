import { apiFormRequest, apiRequest } from './client'
import type { User } from './auth'

export async function fetchProfile(): Promise<User> {
  return apiRequest<User>('/api/auth/profile/')
}

export async function updateProfile(payload: {
  first_name?: string
  last_name?: string
  photo?: File | null
}): Promise<User> {
  const formData = new FormData()
  if (payload.first_name !== undefined) {
    formData.append('first_name', payload.first_name)
  }
  if (payload.last_name !== undefined) {
    formData.append('last_name', payload.last_name)
  }
  if (payload.photo) {
    formData.append('photo', payload.photo)
  }
  return apiFormRequest<User>('/api/auth/profile/', formData, 'PATCH')
}
