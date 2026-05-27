import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AuthFormLayout, {
  AuthLink,
  inputClass,
  primaryButtonClass,
} from '../components/AuthFormLayout'
import { getApiErrorMessage, useAuth } from '../context/AuthContext'

const RegisterPage: React.FC = () => {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password !== passwordConfirm) {
      setError('Пароли не совпадают')
      return
    }
    setSubmitting(true)
    try {
      await register({
        username: username.trim(),
        email: email.trim(),
        password,
        password_confirm: passwordConfirm,
      })
      navigate('/')
    } catch (err) {
      setError(getApiErrorMessage(err, 'Не удалось зарегистрироваться'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthFormLayout
      title="Регистрация"
      subtitle="Создайте аккаунт для работы с ORSA"
      footer={
        <>
          Уже есть аккаунт? <AuthLink to="/login">Войти</AuthLink>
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
          <label htmlFor="username" className="text-xs text-purple-300/90">
            Имя пользователя
          </label>
          <input
            id="username"
            type="text"
            autoComplete="username"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className={inputClass}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className="text-xs text-purple-300/90">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="password" className="text-xs text-purple-300/90">
            Пароль
          </label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="password_confirm" className="text-xs text-purple-300/90">
            Повторите пароль
          </label>
          <input
            id="password_confirm"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={passwordConfirm}
            onChange={(e) => setPasswordConfirm(e.target.value)}
            className={inputClass}
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className={primaryButtonClass}
        >
          {submitting ? 'Регистрация…' : 'Зарегистрироваться'}
        </button>
      </form>
    </AuthFormLayout>
  )
}

export default RegisterPage
