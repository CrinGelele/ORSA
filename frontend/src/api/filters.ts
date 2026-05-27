import { apiRequest } from './client'

export interface Filter {
  id: number
  name: string
  color: string
  effective_wavelength_nm: number
}

export async function fetchFilters(): Promise<Filter[]> {
  return apiRequest<Filter[]>('/api/filters/')
}
