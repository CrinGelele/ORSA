import React from 'react'
import { Link } from 'react-router-dom'

interface AuthFormLayoutProps {
  title: string
  subtitle?: string
  children: React.ReactNode
  footer?: React.ReactNode
}

const AuthFormLayout: React.FC<AuthFormLayoutProps> = ({
  title,
  subtitle,
  children,
  footer,
}) => (
  <main className="flex min-h-0 flex-1 flex-col overflow-y-auto p-6">
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
      <div className="rounded-2xl border border-purple-500/20 bg-gray-900/60 p-8">
        <h1 className="mb-1 text-2xl font-bold text-white">{title}</h1>
        {subtitle && (
          <p className="mb-6 text-sm text-purple-200/70">{subtitle}</p>
        )}
        {!subtitle && <div className="mb-6" />}
        {children}
        {footer && (
          <div className="mt-6 border-t border-purple-500/20 pt-4 text-center text-sm text-purple-200/70">
            {footer}
          </div>
        )}
      </div>
    </div>
  </main>
)

export const inputClass =
  'w-full rounded-xl border border-purple-500/30 bg-gray-900/80 px-3 py-2.5 text-sm text-gray-200 outline-none placeholder:text-purple-500/60 focus:border-purple-400/50'

export const primaryButtonClass =
  'w-full rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg transition-all hover:from-purple-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-50'

export const linkClass = 'text-purple-300 hover:text-purple-200 transition-colors'

export const AuthLink: React.FC<{ to: string; children: React.ReactNode }> = ({
  to,
  children,
}) => (
  <Link to={to} className={linkClass}>
    {children}
  </Link>
)

export default AuthFormLayout
