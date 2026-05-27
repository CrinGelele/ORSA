import { apiRequest } from './client'

export interface ProjectTag {
  id: number
  name: string
  color: string
}

export interface Project {
  id: number
  name: string
  created_at: string
  tags: ProjectTag[]
  role: 'admin' | 'read' | 'write' | string
  can_edit: boolean
  can_manage: boolean
}

export interface ProjectResult {
  id: number
  project: number
  redshift: number | null
  distance: number | null
  confidence: number | null
  model_version: string
  status: string
  created_at: string
  image_count: number
}

export async function fetchProjects(): Promise<Project[]> {
  return apiRequest<Project[]>('/api/projects/')
}

export async function fetchProject(id: number): Promise<Project> {
  return apiRequest<Project>(`/api/projects/${id}/`)
}

export async function createProject(name: string): Promise<Project> {
  return apiRequest<Project>('/api/projects/', {
    method: 'POST',
    body: JSON.stringify({ name }),
  })
}

export async function updateProject(
  id: number,
  payload: { name?: string; tag_ids?: number[] },
): Promise<Project> {
  return apiRequest<Project>(`/api/projects/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export async function deleteProject(id: number): Promise<void> {
  await apiRequest<void>(`/api/projects/${id}/`, {
    method: 'DELETE',
  })
}

export async function predictProject(id: number): Promise<ProjectResult> {
  return apiRequest<ProjectResult>(`/api/projects/${id}/predict/`, {
    method: 'POST',
  })
}

export async function fetchProjectResults(projectId: number): Promise<ProjectResult[]> {
  return apiRequest<ProjectResult[]>(`/api/projects/${projectId}/results/`)
}
