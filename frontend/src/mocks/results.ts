export interface ProjectResult {
  id: string
  photoCount: number
  redshift: number | null
  distance: number | null
  userComment: string
}

export const MOCK_RESULTS: ProjectResult[] = [
  {
    id: 'res-1',
    photoCount: 3,
    redshift: 0.042,
    distance: 180.5,
    userComment: 'Галактика M87, хорошее качество',
  },
  {
    id: 'res-2',
    photoCount: 2,
    redshift: 0.089,
    distance: 380.2,
    userComment: 'Требует повторного анализа',
  },
]

export interface Tag {
  id: string
  label: string
  color: string
}

export const MOCK_TAGS: Tag[] = [
  { id: 'tag-1', label: 'Метка1', color: '#16A34A' },
  { id: 'tag-2', label: 'Метка2', color: '#2563EB' },
  { id: 'tag-3', label: 'Архив',  color: '#9333EA' },
]

export interface SidebarProject {
  id: string
  name: string
  date: string
}

export const SIDEBAR_PROJECTS: SidebarProject[] = [
  { id: 'p-1', name: 'NGC 4889',       date: '18.04.2026' },
  { id: 'p-2', name: 'Andromeda M31',  date: '15.04.2026' },
  { id: 'p-3', name: 'Virgo Cluster',  date: '10.04.2026' },
  { id: 'p-4', name: 'Crab Nebula',    date: '05.04.2026' },
  { id: 'p-5', name: 'Orion Nebula',   date: '01.04.2026' },
]
