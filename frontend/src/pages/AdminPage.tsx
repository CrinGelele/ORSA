import React, { useCallback, useEffect, useState } from 'react'
import {
  inputClass,
  primaryButtonClass,
} from '../components/AuthFormLayout'
import {
  adminLogin,
  adminLogout,
  fetchAdminSession,
  type AdminSession,
} from '../api/adminAuth'
import {
  createAdminFilter,
  deleteAdminFilter,
  fetchAdminFilters,
  updateAdminFilter,
  type Filter,
} from '../api/adminFilters'
import { getAdminToken, setAdminToken } from '../api/adminClient'
import { getApiErrorMessage } from '../context/AuthContext'

const COLOR_PRESETS = [
  '#7C3AED',
  '#2563EB',
  '#16A34A',
  '#DC2626',
  '#92400E',
  '#F59E0B',
]

const emptyForm = () => ({
  name: '',
  effective_wavelength_nm: '',
  color: COLOR_PRESETS[0],
})

const AdminLoginForm: React.FC<{ onSuccess: (session: AdminSession) => void }> = ({
  onSuccess,
}) => {
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const session = await adminLogin(login.trim(), password)
      onSuccess(session)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Не удалось войти'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-screen flex-1 items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-purple-500/20 bg-gray-900/60 p-8">
        <h1 className="mb-1 text-2xl font-bold text-white">Админ-панель</h1>
        <p className="mb-6 text-sm text-purple-200/70">Вход для администратора</p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <p className="rounded-xl border border-red-500/30 bg-red-950/40 px-3 py-2 text-sm text-red-200">
              {error}
            </p>
          )}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="admin-login" className="text-xs text-purple-300/90">
              Логин
            </label>
            <input
              id="admin-login"
              type="text"
              autoComplete="username"
              required
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="admin-password" className="text-xs text-purple-300/90">
              Пароль
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
          </div>
          <button type="submit" disabled={submitting} className={primaryButtonClass}>
            {submitting ? 'Вход…' : 'Войти'}
          </button>
        </form>
      </div>
    </main>
  )
}

const AdminFiltersPanel: React.FC<{
  session: AdminSession
  onLogout: () => void
}> = ({ session, onLogout }) => {
  const [filters, setFilters] = useState<Filter[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setFilters(await fetchAdminFilters())
    } catch (err) {
      setError(getApiErrorMessage(err, 'Не удалось загрузить фильтры'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const resetForm = () => {
    setEditingId(null)
    setForm(emptyForm())
  }

  const startEdit = (filter: Filter) => {
    setEditingId(filter.id)
    setForm({
      name: filter.name,
      effective_wavelength_nm: String(filter.effective_wavelength_nm),
      color: filter.color,
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const name = form.name.trim()
    const wavelength = Number(form.effective_wavelength_nm)
    if (!name || !Number.isFinite(wavelength) || wavelength <= 0) return

    setSaving(true)
    setError(null)
    const payload = {
      name,
      effective_wavelength_nm: wavelength,
      color: form.color,
    }
    try {
      if (editingId) {
        const updated = await updateAdminFilter(editingId, payload)
        setFilters((prev) => prev.map((f) => (f.id === editingId ? updated : f)))
      } else {
        const created = await createAdminFilter(payload)
        setFilters((prev) =>
          [...prev, created].sort(
            (a, b) => a.effective_wavelength_nm - b.effective_wavelength_nm,
          ),
        )
      }
      resetForm()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Не удалось сохранить фильтр'))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (filter: Filter) => {
    if (!window.confirm(`Удалить фильтр «${filter.name}»?`)) return
    setDeletingId(filter.id)
    setError(null)
    try {
      await deleteAdminFilter(filter.id)
      setFilters((prev) => prev.filter((f) => f.id !== filter.id))
      if (editingId === filter.id) resetForm()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Не удалось удалить фильтр'))
    } finally {
      setDeletingId(null)
    }
  }

  const handleLogout = async () => {
    await adminLogout()
    onLogout()
  }

  return (
    <main className="flex min-h-screen flex-1 flex-col overflow-y-auto p-6">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white">Фильтры</h1>
            <p className="text-sm text-purple-200/70">
              Администратор: {session.username}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-xl border border-purple-500/30 px-4 py-2 text-sm text-purple-200 transition-colors hover:bg-purple-900/40"
          >
            Выйти
          </button>
        </div>

        {error && (
          <p className="rounded-xl border border-red-500/30 bg-red-950/40 px-4 py-2 text-sm text-red-200">
            {error}
          </p>
        )}

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-purple-500/20 bg-gray-900/60 p-5"
        >
          <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-purple-400">
            {editingId ? 'Редактирование фильтра' : 'Новый фильтр'}
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label className="text-xs text-purple-300/90">Название</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-purple-300/90">λ эфф., нм</label>
              <input
                type="number"
                required
                min={1}
                step={0.1}
                value={form.effective_wavelength_nm}
                onChange={(e) =>
                  setForm((f) => ({ ...f, effective_wavelength_nm: e.target.value }))
                }
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-purple-300/90">Цвет</label>
              <div className="flex flex-wrap items-center gap-2">
                {COLOR_PRESETS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, color }))}
                    className={`h-8 w-8 rounded-full ring-2 ring-offset-2 ring-offset-gray-900 ${
                      form.color === color ? 'ring-purple-300' : 'ring-transparent'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
                <input
                  type="text"
                  value={form.color}
                  onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))}
                  className={`${inputClass} max-w-[7rem]`}
                  pattern="^#[0-9A-Fa-f]{6}$"
                  title="#RRGGBB"
                />
              </div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="submit" disabled={saving} className={primaryButtonClass}>
              {saving ? 'Сохранение…' : editingId ? 'Сохранить' : 'Добавить'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-2xl border border-purple-500/30 px-5 py-3 text-sm text-purple-200 hover:bg-purple-900/40"
              >
                Отмена
              </button>
            )}
          </div>
        </form>

        <div className="overflow-hidden rounded-2xl border border-purple-500/20 bg-gray-900/60">
          {loading ? (
            <p className="px-4 py-8 text-center text-sm text-purple-400/70">Загрузка…</p>
          ) : filters.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-purple-400/70">
              Фильтров пока нет
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-purple-500/20 text-left text-[10px] uppercase tracking-wide text-purple-300">
                  <th className="px-4 py-3">Название</th>
                  <th className="px-4 py-3">λ, нм</th>
                  <th className="px-4 py-3">Цвет</th>
                  <th className="px-4 py-3 text-right">Действия</th>
                </tr>
              </thead>
              <tbody>
                {filters.map((filter) => (
                  <tr
                    key={filter.id}
                    className="border-b border-purple-500/10 last:border-0"
                  >
                    <td className="px-4 py-3 text-gray-200">{filter.name}</td>
                    <td className="px-4 py-3 text-gray-300">
                      {filter.effective_wavelength_nm}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="h-5 w-5 rounded-full"
                          style={{ backgroundColor: filter.color }}
                        />
                        <span className="text-purple-300/80">{filter.color}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => startEdit(filter)}
                        className="mr-3 text-xs text-purple-300 hover:text-purple-100"
                      >
                        Изменить
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(filter)}
                        disabled={deletingId === filter.id}
                        className="text-xs text-red-300/90 hover:text-red-200 disabled:opacity-50"
                      >
                        {deletingId === filter.id ? '…' : 'Удалить'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </main>
  )
}

const AdminPage: React.FC = () => {
  const [session, setSession] = useState<AdminSession | null>(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    const token = getAdminToken()
    if (!token) {
      setChecking(false)
      return
    }
    fetchAdminSession()
      .then(setSession)
      .catch(() => {
        setAdminToken(null)
        setSession(null)
      })
      .finally(() => setChecking(false))
  }, [])

  if (checking) {
    return (
      <main className="flex min-h-screen flex-1 items-center justify-center text-purple-300">
        Загрузка…
      </main>
    )
  }

  if (!session) {
    return <AdminLoginForm onSuccess={setSession} />
  }

  return (
    <AdminFiltersPanel
      session={session}
      onLogout={() => setSession(null)}
    />
  )
}

export default AdminPage
