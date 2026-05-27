import React, { useCallback, useEffect, useState } from 'react'
import {
  fetchProjectAccess,
  grantProjectAccess,
  updateProjectAccess,
  type ProjectAccessMember,
} from '../api/access'
import { getApiErrorMessage } from '../context/AuthContext'

const panelClass =
  'flex h-full min-h-0 flex-col rounded-2xl border border-purple-500/20 bg-gray-900/60 p-4'

function formatGrantedAt(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return iso
  }
}

interface ProjectAccessPanelProps {
  projectId: number
}

const ProjectAccessPanel: React.FC<ProjectAccessPanelProps> = ({ projectId }) => {
  const [members, setMembers] = useState<ProjectAccessMember[]>([])
  const [username, setUsername] = useState('')
  const [loading, setLoading] = useState(true)
  const [granting, setGranting] = useState(false)
  const [togglingId, setTogglingId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setMembers(await fetchProjectAccess(projectId))
    } catch (err) {
      setError(getApiErrorMessage(err, 'Не удалось загрузить список доступа'))
    } finally {
      setLoading(false)
    }
  }, [projectId])

  useEffect(() => {
    load()
  }, [load])

  const handleGrant = async (e: React.FormEvent) => {
    e.preventDefault()
    const nick = username.trim()
    if (!nick || granting) return
    setGranting(true)
    setError(null)
    try {
      const member = await grantProjectAccess(projectId, nick)
      setMembers((prev) => {
        const without = prev.filter((m) => m.username !== member.username)
        return [...without, member]
      })
      setUsername('')
    } catch (err) {
      setError(getApiErrorMessage(err, 'Не удалось добавить пользователя'))
    } finally {
      setGranting(false)
    }
  }

  const handleToggleAccess = async (member: ProjectAccessMember) => {
    const nextRole = member.role === 'read' ? 'denied' : 'read'
    setTogglingId(member.id)
    setError(null)
    try {
      const updated = await updateProjectAccess(projectId, member.id, nextRole)
      setMembers((prev) =>
        prev.map((m) => (m.id === member.id ? updated : m)),
      )
    } catch (err) {
      setError(getApiErrorMessage(err, 'Не удалось изменить доступ'))
    } finally {
      setTogglingId(null)
    }
  }

  return (
    <div className={panelClass}>
      <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-purple-400">
        Доступ к проекту
      </p>
      <p className="mb-3 text-[10px] leading-relaxed text-purple-400/60">
        Добавленные пользователи остаются в списке. Переключайте просмотр или запрет
        — проект исчезнет из их сайдбара при запрете.
      </p>

      {error && (
        <p className="mb-2 rounded-lg border border-red-500/30 bg-red-950/40 px-3 py-1.5 text-xs text-red-200">
          {error}
        </p>
      )}

      <form onSubmit={handleGrant} className="mb-3 flex gap-2">
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Ник пользователя"
          className="min-w-0 flex-1 rounded-xl border border-purple-500/30 bg-black/25 px-3 py-2 text-sm text-gray-200 outline-none placeholder:text-purple-500/50 focus:border-purple-400/50"
        />
        <button
          type="submit"
          disabled={granting || !username.trim()}
          className="shrink-0 rounded-xl border border-purple-500/40 bg-purple-900/40 px-4 py-2 text-sm font-medium text-purple-100 transition-colors hover:bg-purple-800/50 disabled:opacity-50"
        >
          {granting ? '…' : 'Добавить'}
        </button>
      </form>

      <div className="max-h-[140px] space-y-1.5 overflow-y-auto">
        {loading ? (
          <p className="text-xs text-purple-500/60">Загрузка…</p>
        ) : members.length === 0 ? (
          <p className="text-xs text-purple-500/60">Пользователи не добавлены</p>
        ) : (
          members.map((m) => {
            const isAllowed = m.role === 'read'
            return (
              <div
                key={m.id}
                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 ${
                  isAllowed
                    ? 'border-purple-500/15 bg-black/20'
                    : 'border-red-500/20 bg-red-950/20'
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm text-purple-100">@{m.username}</p>
                  <p className="text-[10px] text-purple-500/50">
                    с {formatGrantedAt(m.granted_at)} ·{' '}
                    {isAllowed ? 'просмотр' : 'запрещено'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleAccess(m)}
                  disabled={togglingId === m.id}
                  className={`shrink-0 text-xs transition-colors disabled:opacity-50 ${
                    isAllowed
                      ? 'text-amber-300/90 hover:text-amber-200'
                      : 'text-emerald-300/90 hover:text-emerald-200'
                  }`}
                >
                  {togglingId === m.id
                    ? '…'
                    : isAllowed
                      ? 'Запретить'
                      : 'Разрешить'}
                </button>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

export default ProjectAccessPanel
