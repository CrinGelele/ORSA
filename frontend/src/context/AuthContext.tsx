import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { User } from '../api/auth'
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from '../api/auth'
import { setAuthToken } from '../api/client'
import { ApiError } from '../api/client'

interface AuthContextValue {
  user: User | null
  loading: boolean
  login: (login: string, password: string) => Promise<void>
  register: (payload: {
    username: string
    email: string
    password: string
    password_confirm: string
  }) => Promise<void>
  logout: () => Promise<void>
  setUser: (user: User | null) => void
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('orsa_token')
    if (!token) {
      setLoading(false)
      return
    }
    fetchCurrentUser()
      .then(setUser)
      .catch(() => {
        setAuthToken(null)
        setUser(null)
      })
      .finally(() => setLoading(false))
  }, [])

  const login = useCallback(async (loginValue: string, password: string) => {
    const u = await loginUser({ login: loginValue, password })
    setUser(u)
  }, [])

  const register = useCallback(
    async (payload: {
      username: string
      email: string
      password: string
      password_confirm: string
    }) => {
      const u = await registerUser(payload)
      setUser(u)
    },
    [],
  )

  const logout = useCallback(async () => {
    await logoutUser()
    setUser(null)
  }, [])

  const refreshUser = useCallback(async () => {
    const u = await fetchCurrentUser()
    setUser(u)
  }, [])

  const value = useMemo(
    () => ({ user, loading, login, register, logout, setUser, refreshUser }),
    [user, loading, login, register, logout, refreshUser],
  )

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}

export function getApiErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) return err.message
  if (err instanceof Error) return err.message
  return fallback
}
