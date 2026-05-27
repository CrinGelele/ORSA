import { apiRequest } from './client'

export interface Tag {
  id: number
  name: string
  color: string
}

export async function fetchTags(): Promise<Tag[]> {
  return apiRequest<Tag[]>('/api/tags/')
}

export async function createTag(name: string, color: string): Promise<Tag> {
  return apiRequest<Tag>('/api/tags/', {
    method: 'POST',
    body: JSON.stringify({ name: name.trim(), color }),
  })
}
