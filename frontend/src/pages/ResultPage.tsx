import React, { useEffect, useRef, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import type { ProjectImage } from '../api/images'
import { fetchResult, type ResultDetail } from '../api/results'
import ImagePreview from '../components/ImagePreview'
import { getApiErrorMessage, useAuth } from '../context/AuthContext'
import { exportElementToPdf } from '../utils/exportResultPdf'

const STATUS_LABELS: Record<string, string> = {
  pending: 'В очереди',
  processing: 'Вычисление…',
  completed: 'Готово',
  failed: 'Ошибка',
}

const metricCardClass =
  'rounded-xl border border-purple-500/20 bg-black/25 px-4 py-3'

function formatDateTime(iso: string): { date: string; time: string } {
  const d = new Date(iso)
  return {
    date: d.toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
    time: d.toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
  }
}

function formatDistanceFormula(result: ResultDetail): string | null {
  if (result.redshift == null || result.distance == null) return null
  const { c_km_s: c, h0: H0, redshift: z, distance: d } = result
  return `d = c · z / H₀ = ${c.toLocaleString('ru-RU')} · ${z.toFixed(4)} / ${H0} ≈ ${d.toFixed(2)} Мпк`
}

const ImageUsedCard: React.FC<{ image: ProjectImage }> = ({ image }) => (
  <div className="flex flex-shrink-0 flex-col items-center gap-2">
    <div className="h-[130px] w-[120px] overflow-hidden rounded-xl bg-black shadow-lg shadow-black/40">
      <ImagePreview image={image} />
    </div>
    <div
      className="h-6 w-6 rounded-full shadow-md"
      style={{ backgroundColor: image.filter_color || '#6b7280' }}
      title={image.filter_name || undefined}
    />
    <span className="max-w-[120px] truncate text-center text-xs text-purple-300/80">
      {image.filter_name || '—'}
    </span>
  </div>
)

const ResultPage: React.FC = () => {
  const { projectId, resultId } = useParams<{ projectId: string; resultId: string }>()
  const { user, loading: authLoading } = useAuth()
  const exportRef = useRef<HTMLDivElement>(null)

  const [result, setResult] = useState<ResultDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)

  const numericResultId = resultId ? Number(resultId) : NaN
  const numericProjectId = projectId ? Number(projectId) : NaN

  useEffect(() => {
    if (!user || Number.isNaN(numericResultId)) return
    setLoading(true)
    setError(null)
    fetchResult(numericResultId)
      .then(setResult)
      .catch((err) => setError(getApiErrorMessage(err, 'Не удалось загрузить результат')))
      .finally(() => setLoading(false))
  }, [user, numericResultId])

  const handleExportPdf = async () => {
    if (!exportRef.current || !result) return
    setExporting(true)
    setError(null)
    try {
      await exportElementToPdf(exportRef.current, `orsa-result-${result.id}.pdf`)
    } catch (err) {
      console.error(err)
      const msg = err instanceof Error ? err.message : ''
      setError(msg ? `Не удалось сформировать PDF: ${msg}` : 'Не удалось сформировать PDF')
    } finally {
      setExporting(false)
    }
  }

  if (!authLoading && !user) {
    return <Navigate to="/login" replace />
  }

  if (Number.isNaN(numericResultId) || Number.isNaN(numericProjectId)) {
    return <Navigate to="/" replace />
  }

  if (authLoading || loading) {
    return (
      <main className="flex min-h-0 flex-1 items-center justify-center p-6 text-purple-300">
        Загрузка результата…
      </main>
    )
  }

  if (!result) {
    return (
      <main className="flex min-h-0 flex-1 items-center justify-center p-6">
        <p className="text-sm text-red-300/90">{error ?? 'Результат не найден'}</p>
      </main>
    )
  }

  const { date, time } = formatDateTime(result.created_at)
  const formula = formatDistanceFormula(result)

  return (
    <main className="flex min-h-0 flex-1 flex-col overflow-hidden p-5">
      {error && (
        <p className="mx-auto mb-2 w-full max-w-4xl shrink-0 rounded-xl border border-red-500/30 bg-red-950/40 px-4 py-2 text-sm text-red-200">
          {error}
        </p>
      )}

      <div className="relative mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col rounded-2xl border border-purple-500/20 bg-gray-900/70 p-5 text-white shadow-xl shadow-purple-950/20">
        <button
          type="button"
          onClick={handleExportPdf}
          disabled={exporting}
          className="absolute right-5 top-5 z-10 rounded-xl border border-purple-500/40 bg-purple-900/50 px-4 py-2 text-xs font-medium text-purple-100 transition-colors hover:border-purple-400/60 hover:bg-purple-800/60 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
        >
          {exporting ? 'PDF…' : 'Экспорт в PDF'}
        </button>

        <div
          ref={exportRef}
          data-pdf-root
          className="flex min-h-0 flex-1 flex-col gap-5 overflow-hidden"
        >
          <header className="shrink-0 border-b border-purple-500/20 pb-3 pr-28">
            <p className="text-xs font-semibold uppercase tracking-widest text-purple-400">
              ORSA · Отчёт о вычислении
            </p>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight">Результат #{result.id}</h1>
            <p className="mt-1 text-sm text-purple-300/70">
              Статус: {STATUS_LABELS[result.status] ?? result.status}
              {result.confidence != null && (
                <> · Уверенность: {(result.confidence * 100).toFixed(1)}%</>
              )}
            </p>
          </header>

          <section className="grid shrink-0 gap-3 sm:grid-cols-2">
            <div className={metricCardClass}>
              <p className="text-xs text-purple-400/80">Красное смещение (z)</p>
              <p className="mt-1.5 text-3xl font-semibold tabular-nums">
                {result.redshift != null ? result.redshift.toFixed(4) : '—'}
              </p>
            </div>
            <div className={metricCardClass}>
              <p className="text-xs text-purple-400/80">Расстояние</p>
              <p className="mt-1.5 text-3xl font-semibold tabular-nums">
                {result.distance != null ? `${result.distance.toFixed(2)} Мпк` : '—'}
              </p>
            </div>
          </section>

          {formula && (
            <div className={`${metricCardClass} shrink-0`}>
              <p className="text-xs text-purple-400/80">Формула (закон Хаббла)</p>
              <p className="mt-1.5 font-mono text-sm leading-snug text-emerald-300/95">
                {formula}
              </p>
            </div>
          )}

          <section className="grid shrink-0 gap-3 sm:grid-cols-2">
            <div className={metricCardClass}>
              <p className="text-xs text-purple-400/80">Дата вычисления</p>
              <p className="mt-1.5 text-sm text-gray-200">{date}</p>
            </div>
            <div className={metricCardClass}>
              <p className="text-xs text-purple-400/80">Время вычисления</p>
              <p className="mt-1.5 text-sm text-gray-200">{time}</p>
            </div>
          </section>

          <section className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <p className="mb-3 shrink-0 text-xs font-semibold uppercase tracking-wide text-purple-400">
              Использованные снимки ({result.image_count})
            </p>
            {result.images.length === 0 ? (
              <p className="text-sm text-purple-500/60">Снимки не сохранены для этого результата</p>
            ) : (
              <div className="flex min-h-0 flex-1 flex-wrap content-start gap-4 overflow-hidden">
                {result.images.map((img) => (
                  <ImageUsedCard key={img.id} image={img} />
                ))}
              </div>
            )}
          </section>

          <footer className="shrink-0 border-t border-purple-500/20 pt-2.5 text-[10px] text-purple-500/50">
            Модель: {result.model_version} · Сформировано в ORSA
          </footer>
        </div>
      </div>
    </main>
  )
}

export default ResultPage
