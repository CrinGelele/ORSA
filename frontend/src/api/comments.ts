import { apiRequest } from './client'

export interface Comment {
  id: number
  project: number
  content: string
  user_id: number
  username: string
  author_name: string
  created_at: string
  updated_at: string
}

export async function fetchProjectComments(projectId: number): Promise<Comment[]> {
  return apiRequest<Comment[]>(`/api/comments/?project=${projectId}`)
}

export async function createComment(
  projectId: number,
  content: string,
): Promise<Comment> {
  return apiRequest<Comment>('/api/comments/', {
    method: 'POST',
    body: JSON.stringify({ project: projectId, content }),
  })
}

export async function updateComment(
  commentId: number,
  content: string,
): Promise<Comment> {
  return apiRequest<Comment>(`/api/comments/${commentId}/`, {
    method: 'PATCH',
    body: JSON.stringify({ content }),
  })
}

export async function deleteComment(commentId: number): Promise<void> {
  await apiRequest<void>(`/api/comments/${commentId}/`, { method: 'DELETE' })
}
