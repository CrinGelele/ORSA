import React, { useCallback, useEffect, useState } from 'react'
import {
  createComment,
  deleteComment,
  fetchProjectComments,
  updateComment,
  type Comment,
} from '../api/comments'
import { getApiErrorMessage, useAuth } from '../context/AuthContext'
import { scrollBarYClass } from '../utils/scrollClasses'

const panelClass =
  'flex h-full min-h-0 flex-col rounded-2xl border border-purple-500/20 bg-gray-900/60 p-4'

const fieldClass =
  'w-full resize-none rounded-lg border border-purple-500/30 bg-gray-900/80 px-2.5 py-1.5 text-sm text-gray-200 outline-none focus:border-purple-400/50'

function formatCommentTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('ru-RU', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

interface ProjectCommentsPanelProps {
  projectId: number
  canManage: boolean
}

const ProjectCommentsPanel: React.FC<ProjectCommentsPanelProps> = ({
  projectId,
  canManage,
}) => {
  const { user } = useAuth()
  const [comments, setComments] = useState<Comment[]>([])
  const [loading, setLoading] = useState(true)
  const [text, setText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editText, setEditText] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setComments(await fetchProjectComments(projectId))
    } catch (err) {
      setError(getApiErrorMessage(err, 'Не удалось загрузить комментарии'))
    } finally {
      setLoading(false)
    }
  }, [projectId])

  useEffect(() => {
    load()
  }, [load])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const content = text.trim()
    if (!content || submitting) return
    setSubmitting(true)
    setError(null)
    try {
      const created = await createComment(projectId, content)
      setComments((prev) => [created, ...prev])
      setText('')
    } catch (err) {
      setError(getApiErrorMessage(err, 'Не удалось отправить комментарий'))
    } finally {
      setSubmitting(false)
    }
  }

  const startEdit = (comment: Comment) => {
    setEditingId(comment.id)
    setEditText(comment.content)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditText('')
  }

  const handleSaveEdit = async (commentId: number) => {
    const content = editText.trim()
    if (!content || savingEdit) return
    setSavingEdit(true)
    setError(null)
    try {
      const updated = await updateComment(commentId, content)
      setComments((prev) =>
        prev.map((c) => (c.id === commentId ? updated : c)),
      )
      cancelEdit()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Не удалось сохранить комментарий'))
    } finally {
      setSavingEdit(false)
    }
  }

  const handleDelete = async (comment: Comment) => {
    if (!window.confirm('Удалить комментарий?')) return
    try {
      await deleteComment(comment.id)
      setComments((prev) => prev.filter((c) => c.id !== comment.id))
      if (editingId === comment.id) cancelEdit()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Не удалось удалить комментарий'))
    }
  }

  return (
    <div className={panelClass}>
      <p className="mb-3 shrink-0 text-xs font-semibold uppercase tracking-widest text-purple-400">
        Комментарии
      </p>

      {error && (
        <p className="mb-2 shrink-0 rounded-lg border border-red-500/30 bg-red-950/40 px-3 py-1.5 text-xs text-red-200">
          {error}
        </p>
      )}

      <div className={`mb-3 min-h-0 flex-1 space-y-2 ${scrollBarYClass}`}>
        {loading ? (
          <p className="text-xs text-purple-500/60">Загрузка…</p>
        ) : comments.length === 0 ? (
          <p className="text-xs text-purple-500/60">Комментариев пока нет</p>
        ) : (
          comments.map((c) => {
            const isAuthor = !!user && user.id === c.user_id
            const canEdit = isAuthor
            const canDelete = isAuthor || canManage
            const isEditing = editingId === c.id
            const showActions = !isEditing && (canEdit || canDelete)

            return (
              <div
                key={c.id}
                className="rounded-xl border border-purple-500/15 bg-black/25 px-3 py-2.5"
              >
                <div className="mb-1 flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-medium text-purple-200">
                      {c.author_name}
                    </span>
                    <span className="ml-2 text-[10px] text-purple-500/60">
                      @{c.username}
                    </span>
                  </div>
                  {showActions && (
                    <div className="flex shrink-0 gap-2">
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => startEdit(c)}
                          className="text-[10px] text-purple-400/70 transition-colors hover:text-purple-200"
                        >
                          Изменить
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(c)}
                          className="text-[10px] text-purple-400/70 transition-colors hover:text-red-300"
                        >
                          Удалить
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="space-y-2">
                    <textarea
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      rows={3}
                      className={fieldClass}
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(c.id)}
                        disabled={savingEdit || !editText.trim()}
                        className="rounded-lg bg-purple-700/60 px-3 py-1 text-xs text-white hover:bg-purple-600/60 disabled:opacity-50"
                      >
                        {savingEdit ? '…' : 'Сохранить'}
                      </button>
                      <button
                        type="button"
                        onClick={cancelEdit}
                        disabled={savingEdit}
                        className="rounded-lg border border-purple-500/30 px-3 py-1 text-xs text-purple-200 hover:bg-purple-900/40 disabled:opacity-50"
                      >
                        Отмена
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-200">
                      {c.content}
                    </p>
                    <p className="mt-1 text-[10px] text-purple-500/50">
                      {formatCommentTime(c.created_at)}
                      {c.updated_at !== c.created_at && ' · изменён'}
                    </p>
                  </>
                )}
              </div>
            )
          })
        )}
      </div>

      <form onSubmit={handleSubmit} className="shrink-0 space-y-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Написать комментарий…"
          rows={2}
          className={fieldClass}
        />
        <button
          type="submit"
          disabled={submitting || !text.trim()}
          className="w-full rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-4 py-2 text-sm font-medium text-white transition-all hover:from-purple-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? 'Отправение…' : 'Отправить'}
        </button>
      </form>
    </div>
  )
}

export default ProjectCommentsPanel
