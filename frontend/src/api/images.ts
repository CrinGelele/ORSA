import { apiFormRequest, apiRequest } from './client'

export interface ProjectImage {
  id: number
  project: number
  image_url: string | null
  is_fits: boolean
  file_name: string
  file_extension: string
  filter: number | null
  filter_color: string
  filter_name: string
  uploaded_at: string
}

export async function fetchProjectImages(projectId: number): Promise<ProjectImage[]> {
  return apiRequest<ProjectImage[]>(`/api/images/?project=${projectId}`)
}

export async function uploadProjectImage(
  projectId: number,
  file: File,
  filterId: number,
): Promise<ProjectImage> {
  const formData = new FormData()
  formData.append('project', String(projectId))
  formData.append('image', file)
  formData.append('filter', String(filterId))
  return apiFormRequest<ProjectImage>('/api/images/', formData, 'POST')
}

export async function replaceProjectImage(
  imageId: number,
  file: File,
): Promise<ProjectImage> {
  const formData = new FormData()
  formData.append('image', file)
  return apiFormRequest<ProjectImage>(`/api/images/${imageId}/`, formData, 'PATCH')
}

export async function deleteProjectImage(imageId: number): Promise<void> {
  await apiRequest<void>(`/api/images/${imageId}/`, { method: 'DELETE' })
}
