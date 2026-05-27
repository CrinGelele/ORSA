import { apiRequest } from './client'

export type AccessRole = 'read' | 'denied'

export interface ProjectAccessMember {
  id: number
  username: string
  role: AccessRole
  granted_at: string
}

export async function fetchProjectAccess(
  projectId: number,
): Promise<ProjectAccessMember[]> {
  return apiRequest<ProjectAccessMember[]>(`/api/projects/${projectId}/access/`)
}

export async function grantProjectAccess(
  projectId: number,
  username: string,
): Promise<ProjectAccessMember> {
  return apiRequest<ProjectAccessMember>(`/api/projects/${projectId}/access/`, {
    method: 'POST',
    body: JSON.stringify({ username }),
  })
}

export async function updateProjectAccess(
  projectId: number,
  memberId: number,
  role: AccessRole,
): Promise<ProjectAccessMember> {
  return apiRequest<ProjectAccessMember>(
    `/api/projects/${projectId}/access/${memberId}/`,
    {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    },
  )
}
