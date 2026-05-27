export interface AstroImage {
  id: string
  filterId: string
  src: string | null
  filterColor: string
}

export const MOCK_IMAGES: AstroImage[] = [
  { id: 'img-1', filterId: 'uv',    src: null, filterColor: '#7C3AED' },
  { id: 'img-2', filterId: 'green', src: null, filterColor: '#16A34A' },
  { id: 'img-3', filterId: 'red',   src: null, filterColor: '#DC2626' },
  { id: 'img-4', filterId: 'blue',  src: null, filterColor: '#2563EB' },
  { id: 'img-5', filterId: 'ir',    src: null, filterColor: '#92400E' },
]
