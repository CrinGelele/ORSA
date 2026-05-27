export interface Filter {
  id: string
  name: string
  color: string
  wavelengthNm: number
}

export const FILTERS: Filter[] = [
  { id: 'uv',    name: 'Ультрафиолетовый', color: '#7C3AED', wavelengthNm: 365 },
  { id: 'blue',  name: 'Синий',            color: '#2563EB', wavelengthNm: 450 },
  { id: 'green', name: 'Зелёный',          color: '#16A34A', wavelengthNm: 550 },
  { id: 'red',   name: 'Красный',          color: '#DC2626', wavelengthNm: 700 },
  { id: 'ir',    name: 'Инфракрасный',     color: '#92400E', wavelengthNm: 850 },
]
