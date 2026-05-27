import type { Filter } from './filters'
import { adminApiRequest } from './adminClient'

export type { Filter }

export interface FilterPayload {
  name: string
  effective_wavelength_nm: number
  color: string
}

export async function fetchAdminFilters(): Promise<Filter[]> {
  return adminApiRequest<Filter[]>('/api/admin/filters/')
}

export async function createAdminFilter(payload: FilterPayload): Promise<Filter> {
  return adminApiRequest<Filter>('/api/admin/filters/', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateAdminFilter(
  id: number,
  payload: FilterPayload,
): Promise<Filter> {
  return adminApiRequest<Filter>(`/api/admin/filters/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export async function deleteAdminFilter(id: number): Promise<void> {
  await adminApiRequest<void>(`/api/admin/filters/${id}/`, { method: 'DELETE' })
}
