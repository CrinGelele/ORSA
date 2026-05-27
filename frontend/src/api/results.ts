import { apiRequest } from './client'
import type { ProjectImage } from './images'
import type { ProjectResult } from './projects'

export interface ResultDetail extends ProjectResult {
  images: ProjectImage[]
  h0: number
  c_km_s: number
}

export async function fetchResult(resultId: number): Promise<ResultDetail> {
  return apiRequest<ResultDetail>(`/api/results/${resultId}/`)
}
