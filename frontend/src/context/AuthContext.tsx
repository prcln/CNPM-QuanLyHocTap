import React, { createContext, useState, useEffect, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { authApi, type DemoAccount } from '@/api/authApi'
import { apiClient } from '@/api/client'
import type { AuthUser, LoginCredentials, RegisterCredentials } from '@/types/auth'

export interface AuthContextType {
  user: AuthUser | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
  login: (credentials: LoginCredentials, rememberMe?: boolean) => Promise<void>
  register: (data: RegisterCredentials) => Promise<void>
  logout: () => Promise<void>
  switchDemoAccount: (demo: DemoAccount) => Promise<void>
  syncUserProfile: (patch: Partial<AuthUser>) => void
  clearError: () => void
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined)

const USER_STORAGE_KEY = 'cnpm_current_user'

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => {
    if (typeof window === 'undefined') return null
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY)
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })
  const [isLoading, setIsLoading] = useState<boolean>(false)
  // Dữ liệu phụ thuộc người đăng nhập: đổi tài khoản thì bỏ toàn bộ cache
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)

  // Listen to 401 Unauthorized events from apiClient
  useEffect(() => {
    const unsubscribe = apiClient.onUnauthorized(() => {
      setUser(null)
      localStorage.removeItem(USER_STORAGE_KEY)
      sessionStorage.removeItem(USER_STORAGE_KEY)
      setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
    })
    return () => unsubscribe()
  }, [])

  // Verify token or active session on startup
  useEffect(() => {
    const token = apiClient.getToken()
    if (token && !user) {
      authApi.getMe().then((fetched) => {
        if (fetched) {
          setUser(fetched)
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(fetched))
        } else {
          apiClient.setToken(null)
          localStorage.removeItem(USER_STORAGE_KEY)
        }
      }).catch(() => {
        apiClient.setToken(null)
        localStorage.removeItem(USER_STORAGE_KEY)
      })
    }
  }, [user])

  const login = useCallback(async (credentials: LoginCredentials, rememberMe: boolean = true) => {
    setIsLoading(true)
    setError(null)
    try {
      const result = await authApi.login(credentials)
      queryClient.clear()
      setUser(result.user)
      if (rememberMe) {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(result.user))
      } else {
        sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(result.user))
      }
    } catch (err: any) {
      const message = err.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.'
      setError(message)
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [queryClient])

  const register = useCallback(async (data: RegisterCredentials) => {
    setIsLoading(true)
    setError(null)
    try {
      const result = await authApi.register(data)
      queryClient.clear()
      setUser(result.user)
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(result.user))
    } catch (err: any) {
      const message = err.message || 'Đăng ký thất bại. Vui lòng kiểm tra lại thông tin.'
      setError(message)
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [queryClient])

  const logout = useCallback(async () => {
    setIsLoading(true)
    try {
      await authApi.logout()
    } finally {
      queryClient.clear()
      setUser(null)
      localStorage.removeItem(USER_STORAGE_KEY)
      sessionStorage.removeItem(USER_STORAGE_KEY)
      localStorage.removeItem('cnpm_access_token')
      setIsLoading(false)
    }
  }, [queryClient])

  const switchDemoAccount = useCallback(async (demo: DemoAccount) => {
    await login({ username: demo.username, password: demo.password }, true)
  }, [login])

  const syncUserProfile = useCallback((patch: Partial<AuthUser>) => {
    setUser((prev) => {
      if (!prev) return prev
      const next = { ...prev, ...patch }
      if (localStorage.getItem(USER_STORAGE_KEY)) {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(next))
      }
      if (sessionStorage.getItem(USER_STORAGE_KEY)) {
        sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(next))
      }
      return next
    })
  }, [])

  const clearError = useCallback(() => setError(null), [])

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    error,
    login,
    register,
    logout,
    switchDemoAccount,
    syncUserProfile,
    clearError,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export { useAuth } from '@/hooks/useAuth'
