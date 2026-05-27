import React, { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import logo from '../assets/logo.png'
import {
  createProject,
  fetchProjects,
  type Project,
} from '../api/projects'
import { getApiErrorMessage, useAuth } from '../context/AuthContext'
import { btnPrimarySmClass } from '../utils/buttonClasses'
import { PROJECTS_CHANGED_EVENT } from '../utils/projectsEvents'
import { scrollBarYClass } from '../utils/scrollClasses'

function userInitial(user: {
  first_name: string
  last_name: string
  username: string
  email: string
}): string {
  const letter =
    user.first_name?.[0] ??
    user.last_name?.[0] ??
    user.username?.[0] ??
    user.email?.[0] ??
    '?'
  return letter.toUpperCase()
}

function formatProjectDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
  } catch {
    return ''
  }
}

function activeProjectIdFromPath(pathname: string): number | null {
  const match = pathname.match(/^\/projects\/(\d+)/)
  return match ? Number(match[1]) : null
}

const LogoutIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden
  >
    <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" y1="12" x2="9" y2="12" />
  </svg>
)

const Sidebar: React.FC = () => {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, logout, loading: authLoading } = useAuth()
  const [projects, setProjects] = useState<Project[]>([])
  const [projectsLoading, setProjectsLoading] = useState(false)
  const [projectsError, setProjectsError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const activeProjectId = activeProjectIdFromPath(pathname)

  const loadProjects = useCallback(async () => {
    setProjectsLoading(true)
    setProjectsError(null)
    try {
      const list = await fetchProjects()
      setProjects(list)
    } catch (err) {
      setProjectsError(getApiErrorMessage(err, 'Не удалось загрузить проекты'))
      setProjects([])
    } finally {
      setProjectsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!user) {
      setProjects([])
      setProjectsError(null)
      return
    }
    loadProjects()
  }, [user, loadProjects])

  useEffect(() => {
    if (!user) return
    const onProjectsChanged = () => loadProjects()
    window.addEventListener(PROJECTS_CHANGED_EVENT, onProjectsChanged)
    return () => window.removeEventListener(PROJECTS_CHANGED_EVENT, onProjectsChanged)
  }, [user, loadProjects])

  const handleLogout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await logout()
      navigate('/')
    } finally {
      setLoggingOut(false)
    }
  }

  const handleCreateProject = async () => {
    if (creating) return
    const name = window.prompt('Название нового проекта')
    if (!name?.trim()) return

    setCreating(true)
    setProjectsError(null)
    try {
      const project = await createProject(name.trim())
      setProjects((prev) => [project, ...prev])
      navigate(`/projects/${project.id}`)
    } catch (err) {
      setProjectsError(getApiErrorMessage(err, 'Не удалось создать проект'))
    } finally {
      setCreating(false)
    }
  }

  return (
    <aside className="h-screen w-[220px] flex-shrink-0 flex flex-col bg-gray-950 border-r border-purple-500/20 shadow-2xl overflow-hidden">
      <Link
        to="/"
        className="flex w-full flex-shrink-0 items-center justify-center gap-3 border-b border-purple-500/20 px-4 py-5 transition-colors hover:bg-white/5"
      >
        <img
          src={logo}
          alt="ORSA"
          className="h-9 w-9 flex-shrink-0 object-contain"
        />
        <span className="text-white font-bold text-lg tracking-widest whitespace-nowrap">
          ORSA
        </span>
      </Link>

      {user && (
        <div className="flex min-h-0 flex-1 flex-col px-2 py-4">
          <div className={`min-h-0 flex-1 ${scrollBarYClass}`}>
            {authLoading || projectsLoading ? (
              <p className="px-3 py-2 text-center text-xs text-purple-400/70">Загрузка…</p>
            ) : projectsError ? (
              <p className="px-3 py-2 text-center text-xs text-red-300/90">{projectsError}</p>
            ) : projects.length === 0 ? (
              <p className="px-3 py-2 text-center text-xs text-purple-400/60">Нет проектов</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {projects.map((project) => {
                  const isActive = activeProjectId === project.id
                  return (
                    <li key={project.id}>
                      <Link
                        to={`/projects/${project.id}`}
                        className={`
                          flex w-full flex-col items-center rounded-2xl px-3 py-2.5 text-center transition-colors
                          ${isActive
                            ? 'bg-gradient-to-r from-purple-600 to-indigo-600 shadow-lg text-white'
                            : 'text-purple-100 hover:bg-white/10'}
                        `}
                      >
                        <span className="max-w-full truncate text-sm font-medium">
                          {project.name}
                          {project.role === 'read' && (
                            <span className="font-normal text-purple-400/70"> · гость</span>
                          )}
                        </span>
                        <span
                          className={`mt-0.5 flex flex-wrap items-center justify-center gap-1.5 text-[10px] ${isActive ? 'text-white/75' : 'text-purple-400/70'}`}
                        >
                          {project.tags[0] && (
                            <>
                              <span
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{ backgroundColor: project.tags[0].color }}
                                title={project.tags[0].name}
                              />
                              <span className="truncate">{project.tags[0].name}</span>
                              <span className="text-purple-500/40">·</span>
                            </>
                          )}
                          <span className="shrink-0">{formatProjectDate(project.created_at)}</span>
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <button
            type="button"
            onClick={handleCreateProject}
            disabled={creating || authLoading}
            className="mt-3 flex w-full flex-shrink-0 items-center justify-center gap-2 rounded-2xl border border-dashed border-purple-500/40 px-3 py-2.5 text-sm font-medium text-purple-200 transition-colors hover:border-purple-400/60 hover:bg-purple-900/30 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="text-lg leading-none">+</span>
            {creating ? 'Создание…' : 'Новый проект'}
          </button>
        </div>
      )}

      {!user && <div className="flex-1" />}

      <div className="flex-shrink-0 border-t border-purple-500/20 px-2 py-4">
        {user ? (
          <div className="flex items-center gap-2 px-2 py-2 text-white">
            <Link
              to="/profile"
              className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-1 transition-colors hover:bg-white/5"
            >
              {user.photo_url ? (
                <img
                  src={user.photo_url}
                  alt=""
                  className="h-9 w-9 flex-shrink-0 rounded-full object-cover"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center text-sm font-bold flex-shrink-0">
                  {userInitial(user)}
                </div>
              )}
              <div className="flex min-w-0 flex-col leading-tight">
                {user.first_name || user.last_name ? (
                  <>
                    {user.first_name ? (
                      <span className="truncate text-sm font-medium">{user.first_name}</span>
                    ) : null}
                    {user.last_name ? (
                      <span className="truncate text-sm font-medium">{user.last_name}</span>
                    ) : null}
                  </>
                ) : (
                  <span className="truncate text-sm font-medium">{user.username}</span>
                )}
                <span className="mt-0.5 truncate text-xs text-white/80">{user.email}</span>
              </div>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              title="Выйти"
              aria-label="Выйти"
              className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border border-purple-500/30 text-purple-300 transition-colors hover:border-purple-400/50 hover:bg-purple-900/40 hover:text-purple-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LogoutIcon />
            </button>
          </div>
        ) : (
          <div className="flex gap-2 px-2">
            <Link to="/login" className={`flex-1 ${btnPrimarySmClass}`}>
              Вход
            </Link>
            <Link
              to="/register"
              className="flex-1 rounded-xl border border-purple-500/40 px-2 py-1.5 text-center text-xs font-medium text-purple-200 transition-colors hover:border-purple-400/60 hover:bg-purple-900/30"
            >
              Регистрация
            </Link>
          </div>
        )}
      </div>
    </aside>
  )
}

export default Sidebar
