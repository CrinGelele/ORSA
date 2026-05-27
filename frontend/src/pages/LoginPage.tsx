import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AuthFormLayout, {
  AuthLink,
  inputClass,
  primaryButtonClass,
} from '../components/AuthFormLayout'
import { getApiErrorMessage, useAuth } from '../context/AuthContext'

const LoginPage: React.FC = () => {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [loginValue, setLoginValue] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await login(loginValue.trim(), password)
      navigate('/')
    } catch (err) {
      setError(getApiErrorMessage(err, 'Не удалось войти'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthFormLayout
      title="Вход"
      subtitle="Войдите по имени пользователя или email"
      footer={
        <>
          Нет аккаунта? <AuthLink to="/register">Зарегистрироваться</AuthLink>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && (
          <p className="rounded-xl border border-red-500/30 bg-red-950/40 px-3 py-2 text-sm text-red-200">
            {error}
          </p>
        )}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="login" className="text-xs text-purple-300/90">
            Логин или email
          </label>
          <input
            id="login"
            type="text"
            autoComplete="username"
            required
            value={loginValue}
            onChange={(e) => setLoginValue(e.target.value)}
            className={inputClass}
            placeholder="user или user@example.com"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="password" className="text-xs text-purple-300/90">
            Пароль
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className={primaryButtonClass}
        >
          {submitting ? 'Вход…' : 'Войти'}
        </button>
      </form>
    </AuthFormLayout>
  )
}

export default LoginPage
