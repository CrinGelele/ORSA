import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import {
  deleteProjectImage,
  fetchProjectImages,
  replaceProjectImage,
  uploadProjectImage,
} from '../api/images'
import type { ProjectImage } from '../api/images'
import { fetchFilters, type Filter } from '../api/filters'
import {
  deleteProject,
  fetchProject,
  fetchProjectResults,
  predictProject,
  updateProject,
  type Project,
  type ProjectResult,
} from '../api/projects'
import { createTag, fetchTags, type Tag } from '../api/tags'
import { notifyProjectsChanged } from '../utils/projectsEvents'
import { scrollBarBothClass, scrollBarXClass } from '../utils/scrollClasses'
import ImagePreview, { imageUploadAccept } from './ImagePreview'
import ProjectAccessPanel from './ProjectAccessPanel'
import ProjectCommentsPanel from './ProjectCommentsPanel'
import { getApiErrorMessage, useAuth } from '../context/AuthContext'

const TAG_COLOR_PRESETS = [
  '#16A34A',
  '#2563EB',
  '#9333EA',
  '#DC2626',
  '#F59E0B',
  '#06B6D4',
]

interface ImageCardProps {
  image: ProjectImage
  canEdit: boolean
  onDelete: () => void
  onReplace: () => void
  deleting: boolean
  replacing: boolean
}

const ImageCard: React.FC<ImageCardProps> = ({
  image,
  canEdit,
  onDelete,
  onReplace,
  deleting,
  replacing,
}) => (
  <div className="flex flex-col items-center gap-2 flex-shrink-0">
    <div className="relative w-[150px] h-[160px] rounded-xl overflow-hidden bg-black">
      {canEdit && (
        <div className="absolute top-2 right-2 z-10 flex gap-1">
          <button
            type="button"
            onClick={onReplace}
            disabled={replacing || deleting}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white/90 backdrop-blur-sm transition hover:bg-purple-600/90 hover:text-white disabled:opacity-50"
            aria-label="Заменить снимок"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
          </button>
          <button
            type="button"
            onClick={onDelete}
            disabled={deleting || replacing}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white/90 backdrop-blur-sm transition hover:bg-red-600/90 hover:text-white disabled:opacity-50"
            aria-label="Удалить снимок"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}
      <ImagePreview image={image} />
    </div>
    <div
      className="h-7 w-7 rounded-full shadow-lg"
      style={{ backgroundColor: image.filter_color || '#6b7280' }}
      title={image.filter_name || undefined}
    />
  </div>
)

const STATUS_LABELS: Record<string, string> = {
  pending: 'В очереди',
  processing: 'Вычисление…',
  completed: 'Готово',
  failed: 'Ошибка',
}

const panelClass =
  'flex h-full min-h-0 flex-col rounded-2xl border border-purple-500/20 bg-gray-900/60 p-4'

interface ResultsTableProps {
  results: ProjectResult[]
  loading: boolean
  projectId: number
}

const ResultsTable: React.FC<ResultsTableProps> = ({ results, loading, projectId }) => {
  const navigate = useNavigate()

  return (
  <div className={panelClass}>
    <p className="mb-3 shrink-0 text-xs font-semibold uppercase tracking-widest text-purple-400">
      Результаты
    </p>
    <div className={`min-h-0 flex-1 ${scrollBarBothClass}`}>
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-purple-500/20">
          <th className="px-3 py-2 text-left text-[10px] font-medium uppercase tracking-wide text-purple-300">Фото</th>
          <th className="px-3 py-2 text-left text-[10px] font-medium uppercase tracking-wide text-purple-300">z</th>
          <th className="px-3 py-2 text-left text-[10px] font-medium uppercase tracking-wide text-purple-300">d, Мпк</th>
          <th className="px-3 py-2 text-left text-[10px] font-medium uppercase tracking-wide text-purple-300">Статус</th>
        </tr>
      </thead>
      <tbody>
        {loading ? (
          <tr>
            <td colSpan={4} className="px-3 py-8 text-center text-xs text-purple-500/60">
              Загрузка результатов…
            </td>
          </tr>
        ) : results.length === 0 ? (
          <tr>
            <td colSpan={4} className="px-3 py-8 text-center text-xs text-purple-500/60">
              Нет результатов
            </td>
          </tr>
        ) : (
          results.map((r) => (
            <tr
              key={r.id}
              onClick={() => navigate(`/projects/${projectId}/results/${r.id}`)}
              className="cursor-pointer border-b border-purple-500/10 transition-colors last:border-0 hover:bg-purple-900/30"
            >
              <td className="px-3 py-2.5 text-gray-300">{r.image_count}</td>
              <td className="px-3 py-2.5 text-gray-300">
                {r.redshift !== null ? r.redshift.toFixed(3) : '—'}
              </td>
              <td className="px-3 py-2.5 text-gray-300">
                {r.distance !== null ? r.distance.toFixed(1) : '—'}
              </td>
              <td className="px-3 py-2.5 text-[10px] text-purple-300/70">
                {STATUS_LABELS[r.status] ?? r.status}
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
    </div>
  </div>
  )
}

const SNAPSHOTS_COLUMN_CLASS = 'w-[min(100%,546px)] shrink-0'

const MainContent: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>()
  const navigate = useNavigate()
  const { user, loading: authLoading } = useAuth()

  const [project, setProject] = useState<Project | null>(null)
  const [images, setImages] = useState<ProjectImage[]>([])
  const [results, setResults] = useState<ProjectResult[]>([])
  const [filters, setFilters] = useState<Filter[]>([])
  const [tags, setTags] = useState<Tag[]>([])

  const [pageLoading, setPageLoading] = useState(true)
  const [pageError, setPageError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const [uploadFilterId, setUploadFilterId] = useState('')
  const [uploading, setUploading] = useState(false)
  const [deletingImageId, setDeletingImageId] = useState<number | null>(null)
  const [replacingImageId, setReplacingImageId] = useState<number | null>(null)
  const [predicting, setPredicting] = useState(false)
  const [savingProject, setSavingProject] = useState(false)
  const [deletingProject, setDeletingProject] = useState(false)

  const [projectName, setProjectName] = useState('')
  const [selectedTagId, setSelectedTagId] = useState<number | null>(null)
  const [showTagDropdown, setShowTagDropdown] = useState(false)
  const [showCreateTag, setShowCreateTag] = useState(false)
  const [newTagName, setNewTagName] = useState('')
  const [newTagColor, setNewTagColor] = useState(TAG_COLOR_PRESETS[0])
  const [creatingTag, setCreatingTag] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const replaceInputRef = useRef<HTMLInputElement>(null)
  const imageScrollRef = useRef<HTMLDivElement>(null)
  const nameSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const numericProjectId = projectId ? Number(projectId) : NaN
  const uploadEnabled = (project?.can_edit ?? false) && uploadFilterId !== '' && !uploading

  const loadPageData = useCallback(async (id: number) => {
    setPageLoading(true)
    setPageError(null)
    try {
      const [proj, imgs, res, filterList, tagList] = await Promise.all([
        fetchProject(id),
        fetchProjectImages(id),
        fetchProjectResults(id),
        fetchFilters(),
        fetchTags(),
      ])
      setProject(proj)
      setProjectName(proj.name)
      setSelectedTagId(proj.tags[0]?.id ?? null)
      setImages(imgs)
      setResults(res)
      setFilters(filterList)
      setTags(tagList)
    } catch (err) {
      setPageError(getApiErrorMessage(err, 'Не удалось загрузить проект'))
      setProject(null)
    } finally {
      setPageLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!user || !projectId || Number.isNaN(numericProjectId)) return
    loadPageData(numericProjectId)
  }, [user, projectId, numericProjectId, loadPageData])

  useEffect(() => {
    const el = imageScrollRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth) return
      const absY = Math.abs(e.deltaY)
      const absX = Math.abs(e.deltaX)
      if (absY >= absX && absY !== 0) {
        e.preventDefault()
        el.scrollLeft += e.deltaY
      }
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [images])

  useEffect(() => {
    return () => {
      if (nameSaveTimerRef.current) clearTimeout(nameSaveTimerRef.current)
    }
  }, [])

  const saveProjectName = useCallback(
    (name: string) => {
      if (!project || name.trim() === project.name) return
      setSavingProject(true)
      updateProject(project.id, { name: name.trim() })
        .then(setProject)
        .catch((err) => setActionError(getApiErrorMessage(err, 'Не удалось сохранить название')))
        .finally(() => setSavingProject(false))
    },
    [project],
  )

  const handleProjectNameChange = (value: string) => {
    setProjectName(value)
    if (!project) return
    if (nameSaveTimerRef.current) clearTimeout(nameSaveTimerRef.current)
    nameSaveTimerRef.current = setTimeout(() => saveProjectName(value), 600)
  }

  const handleTagSelect = async (tag: Tag) => {
    if (!project) return
    setSelectedTagId(tag.id)
    setShowTagDropdown(false)
    setActionError(null)
    try {
      const updated = await updateProject(project.id, { tag_ids: [tag.id] })
      setProject(updated)
      setSelectedTagId(updated.tags[0]?.id ?? tag.id)
      notifyProjectsChanged()
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Не удалось обновить метку'))
    }
  }

  const handleCreateTag = async (e: React.FormEvent) => {
    e.preventDefault()
    const name = newTagName.trim()
    if (!name || creatingTag) return
    setCreatingTag(true)
    setActionError(null)
    try {
      const tag = await createTag(name, newTagColor)
      setTags((prev) => [...prev, tag].sort((a, b) => a.name.localeCompare(b.name, 'ru')))
      setNewTagName('')
      setShowCreateTag(false)
      await handleTagSelect(tag)
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Не удалось создать метку'))
    } finally {
      setCreatingTag(false)
    }
  }

  const handleReplacePick = (imageId: number) => {
    if (!project?.can_edit || replacingImageId !== null) return
    setReplacingImageId(imageId)
    replaceInputRef.current?.click()
  }

  const handleReplaceFileChange: React.ChangeEventHandler<HTMLInputElement> = async (e) => {
    const file = e.target.files?.[0]
    const imageId = replacingImageId
    if (!file || !imageId) return
    setActionError(null)
    try {
      const updated = await replaceProjectImage(imageId, file)
      setImages((prev) => prev.map((img) => (img.id === imageId ? updated : img)))
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Не удалось заменить снимок'))
    } finally {
      setReplacingImageId(null)
      e.target.value = ''
    }
  }

  const handleDeleteImage = async (imageId: number) => {
    setDeletingImageId(imageId)
    setActionError(null)
    try {
      await deleteProjectImage(imageId)
      setImages((prev) => prev.filter((img) => img.id !== imageId))
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Не удалось удалить снимок'))
    } finally {
      setDeletingImageId(null)
    }
  }

  const handlePickFile = () => {
    if (!project?.can_edit || !uploadEnabled) return
    fileInputRef.current?.click()
  }

  const handleFileChange: React.ChangeEventHandler<HTMLInputElement> = async (e) => {
    const file = e.target.files?.[0]
    if (!file || !uploadFilterId || !project) return
    setUploading(true)
    setActionError(null)
    try {
      const created = await uploadProjectImage(
        project.id,
        file,
        Number(uploadFilterId),
      )
      setImages((prev) => [...prev, created])
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Не удалось загрузить снимок'))
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const handleRun = async () => {
    if (!project || !project.can_edit || predicting) return
    setPredicting(true)
    setActionError(null)
    try {
      await predictProject(project.id)
      const res = await fetchProjectResults(project.id)
      setResults(res)
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Не удалось запустить вычисление'))
    } finally {
      setPredicting(false)
    }
  }

  const handleDeleteProject = async () => {
    if (!project || !project.can_manage || deletingProject) return
    if (!window.confirm(`Удалить проект «${project.name}»? Это действие необратимо.`)) {
      return
    }
    setDeletingProject(true)
    setActionError(null)
    try {
      await deleteProject(project.id)
      notifyProjectsChanged()
      navigate('/')
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Не удалось удалить проект'))
      setDeletingProject(false)
    }
  }

  if (!authLoading && !user) {
    return <Navigate to="/login" replace />
  }

  if (!projectId || Number.isNaN(numericProjectId)) {
    return (
      <main className="flex min-h-0 flex-1 items-center justify-center p-6">
        <p className="text-center text-sm text-purple-300/80">
          Выберите проект в боковой панели или создайте новый.
        </p>
      </main>
    )
  }

  if (authLoading || pageLoading) {
    return (
      <main className="flex min-h-0 flex-1 items-center justify-center p-6 text-purple-300">
        Загрузка проекта…
      </main>
    )
  }

  if (pageError || !project) {
    return (
      <main className="flex min-h-0 flex-1 items-center justify-center p-6">
        <p className="text-center text-sm text-red-300/90">
          {pageError ?? 'Проект не найден'}
        </p>
      </main>
    )
  }

  const selectedTag =
    tags.find((t) => t.id === selectedTagId) ?? project.tags[0] ?? null
  const isViewer = project.role === 'read'
  const canEdit = project.can_edit

  return (
    <main className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-6">
      {actionError && (
        <p className="rounded-xl border border-red-500/30 bg-red-950/40 px-4 py-2 text-sm text-red-200">
          {actionError}
        </p>
      )}

      {isViewer && (
        <p className="rounded-xl border border-amber-500/30 bg-amber-950/30 px-4 py-2 text-sm text-amber-100/90">
          Режим просмотра: доступны результаты, экспорт PDF и комментарии.
        </p>
      )}

      <div
        className={`flex w-full min-w-0 gap-6 ${!canEdit ? 'pointer-events-none opacity-50' : ''}`}
      >
        <div className={`flex min-h-0 min-w-0 flex-col ${SNAPSHOTS_COLUMN_CLASS}`}>
          <div className={panelClass}>
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-purple-400">Снимки</p>
            <div ref={imageScrollRef} className={`min-w-0 w-full ${scrollBarXClass}`}>
              <div className="flex w-max gap-3">
                {images.length === 0 ? (
                  <p className="px-2 py-4 text-xs text-purple-500/60">Снимков пока нет</p>
                ) : (
                  images.map((img) => (
                    <ImageCard
                      key={img.id}
                      image={img}
                      canEdit={canEdit}
                      deleting={deletingImageId === img.id}
                      replacing={replacingImageId === img.id}
                      onDelete={() => handleDeleteImage(img.id)}
                      onReplace={() => handleReplacePick(img.id)}
                    />
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className={panelClass}>
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-purple-400">Загрузка</p>
            <input
              ref={fileInputRef}
              type="file"
              accept={imageUploadAccept}
              className="hidden"
              onChange={handleFileChange}
            />
            <input
              ref={replaceInputRef}
              type="file"
              accept={imageUploadAccept}
              className="hidden"
              onChange={handleReplaceFileChange}
            />
            <button
              type="button"
              onClick={handlePickFile}
              disabled={!uploadEnabled}
              className={`
                flex h-[160px] w-full flex-col items-center justify-center rounded-xl border-2 border-dashed transition-all
                ${uploadEnabled
                  ? 'cursor-pointer border-purple-500/50 bg-purple-900/20 hover:border-purple-400/60 hover:bg-purple-800/30'
                  : 'cursor-not-allowed border-purple-500/20 bg-gray-900/40 opacity-50'}
              `}
            >
              <div
                className={`
                  flex h-12 w-12 items-center justify-center rounded-full border-2 border-dashed transition-colors
                  ${uploadEnabled ? 'border-purple-500/50' : 'border-purple-500/25'}
                `}
              >
                <span className={`text-2xl leading-none ${uploadEnabled ? 'text-purple-400' : 'text-purple-600/40'}`}>
                  {uploading ? '…' : '+'}
                </span>
              </div>
              <span className="mt-2 px-2 text-center text-[10px] text-purple-400/80">
                {uploading
                  ? 'Загрузка…'
                  : uploadEnabled
                    ? 'Нажмите, чтобы выбрать файл'
                    : 'Сначала выберите фильтр ниже'}
              </span>
            </button>

            <div className="mt-3 flex w-full flex-col gap-1.5">
              <label htmlFor="upload-filter" className="text-xs text-purple-300/90">
                Фильтр для загрузки
              </label>
              <select
                id="upload-filter"
                value={uploadFilterId}
                onChange={(e) => setUploadFilterId(e.target.value)}
                className="w-full rounded-xl border border-purple-500/30 bg-gray-900/80 px-3 py-2.5 text-sm text-gray-200 outline-none focus:border-purple-400/50"
              >
                <option value="">— Выберите фильтр —</option>
                {filters.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className={panelClass}>
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-purple-400">Проект</p>
            <div className="flex flex-col gap-3">
              <div className="rounded-2xl border border-purple-500/20 bg-black/20 px-4 py-3">
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => handleProjectNameChange(e.target.value)}
                  onBlur={() => saveProjectName(projectName)}
                  placeholder="Название проекта"
                  disabled={savingProject || !canEdit}
                  readOnly={!canEdit}
                  className="w-full bg-transparent text-sm text-gray-200 outline-none placeholder:text-purple-500/60 disabled:opacity-60"
                />
              </div>

              {canEdit ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setShowTagDropdown((v) => !v)
                      setShowCreateTag(false)
                    }}
                    className="flex w-full items-center justify-between rounded-2xl border border-purple-500/20 bg-black/20 px-4 py-3 text-sm text-gray-200 transition-colors hover:border-purple-400/40"
                  >
                    <div className="flex items-center gap-2">
                      {selectedTag ? (
                        <>
                          <span
                            className="h-3.5 w-3.5 rounded-full"
                            style={{ backgroundColor: selectedTag.color }}
                          />
                          <span>{selectedTag.name}</span>
                        </>
                      ) : (
                        <span className="text-purple-400/70">Выберите или создайте метку</span>
                      )}
                    </div>
                    <svg className="h-3.5 w-3.5 text-purple-400 opacity-70" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  {showTagDropdown && (
                    <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-64 overflow-y-auto rounded-xl border border-purple-500/30 bg-gray-900 shadow-2xl">
                      {tags.map((tag) => (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => handleTagSelect(tag)}
                          className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-purple-200 transition-colors hover:bg-purple-900/50"
                        >
                          <span className="h-3 w-3 rounded-full" style={{ backgroundColor: tag.color }} />
                          {tag.name}
                        </button>
                      ))}
                      <div className="border-t border-purple-500/20 p-2">
                        {showCreateTag ? (
                          <form onSubmit={handleCreateTag} className="space-y-2 px-1 py-1">
                            <input
                              type="text"
                              value={newTagName}
                              onChange={(e) => setNewTagName(e.target.value)}
                              placeholder="Название метки"
                              className="w-full rounded-lg border border-purple-500/30 bg-black/30 px-3 py-2 text-sm text-gray-200 outline-none focus:border-purple-400/50"
                              autoFocus
                            />
                            <div className="flex flex-wrap gap-2">
                              {TAG_COLOR_PRESETS.map((color) => (
                                <button
                                  key={color}
                                  type="button"
                                  onClick={() => setNewTagColor(color)}
                                  className={`h-6 w-6 rounded-full ring-2 ring-offset-2 ring-offset-gray-900 ${
                                    newTagColor === color ? 'ring-purple-300' : 'ring-transparent'
                                  }`}
                                  style={{ backgroundColor: color }}
                                  aria-label={`Цвет ${color}`}
                                />
                              ))}
                            </div>
                            <div className="flex gap-2">
                              <button
                                type="submit"
                                disabled={creatingTag || !newTagName.trim()}
                                className="flex-1 rounded-lg bg-purple-700/60 py-1.5 text-xs text-white hover:bg-purple-600/60 disabled:opacity-50"
                              >
                                {creatingTag ? '…' : 'Создать'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setShowCreateTag(false)}
                                className="rounded-lg border border-purple-500/30 px-3 py-1.5 text-xs text-purple-200 hover:bg-purple-900/40"
                              >
                                Отмена
                              </button>
                            </div>
                          </form>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setShowCreateTag(true)}
                            className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-purple-300 transition-colors hover:bg-purple-900/50"
                          >
                            <span className="text-lg leading-none">+</span>
                            Создать метку
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : selectedTag ? (
                <div className="flex items-center gap-2 rounded-2xl border border-purple-500/20 bg-black/20 px-4 py-3 text-sm text-gray-200">
                  <span
                    className="h-3.5 w-3.5 rounded-full"
                    style={{ backgroundColor: selectedTag.color }}
                  />
                  <span>{selectedTag.name}</span>
                </div>
              ) : null}

              <button
                type="button"
                onClick={handleRun}
                disabled={predicting || images.length === 0}
                className="w-full rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg transition-all hover:from-purple-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {predicting ? 'Вычисление…' : 'Запустить вычисление'}
              </button>

              {project.can_manage && (
                <button
                  type="button"
                  onClick={handleDeleteProject}
                  disabled={deletingProject}
                  className="w-full rounded-2xl border border-red-500/40 bg-red-950/30 px-5 py-3 text-sm font-semibold text-red-200 transition-colors hover:bg-red-900/40 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {deletingProject ? 'Удаление…' : 'Удалить проект'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div
        className={`grid min-h-[320px] min-w-0 flex-1 gap-4 ${
          project.can_manage
            ? 'grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)]'
            : 'grid-cols-[minmax(0,1fr)_minmax(0,2fr)]'
        }`}
      >
        <ResultsTable results={results} loading={false} projectId={project.id} />
        <ProjectCommentsPanel
          projectId={project.id}
          canManage={project.can_manage}
        />
        {project.can_manage && <ProjectAccessPanel projectId={project.id} />}
      </div>
    </main>
  )
}

export default MainContent
