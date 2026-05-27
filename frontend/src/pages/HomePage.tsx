import React from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { btnPrimaryClass, btnSecondaryClass } from '../utils/buttonClasses'

const HomePage: React.FC = () => {
  const { user } = useAuth()

  return (
    <main className="flex min-h-0 flex-1 flex-col overflow-y-auto p-6">
      <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-purple-500/20 bg-gray-900/60 px-8 py-16 text-center">
        <h1 className="mb-4 text-3xl font-bold tracking-tight text-white">
          {user ? `С возвращением, ${user.username}` : 'Добро пожаловать в ORSA'}
        </h1>
        <p className="max-w-xl text-base leading-relaxed text-purple-200/80">
          Платформа для анализа астрономических снимков и расчёта космологических параметров.
          Выберите раздел в меню слева или перейдите в проекты, чтобы начать работу.
        </p>
        {!user && (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/login" className={btnPrimaryClass}>
              Вход
            </Link>
            <Link to="/register" className={btnSecondaryClass}>
              Регистрация
            </Link>
          </div>
        )}
      </div>
    </main>
  )
}

export default HomePage
