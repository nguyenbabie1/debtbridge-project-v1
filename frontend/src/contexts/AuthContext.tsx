import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, tokenStorage } from '../lib/api'
import type { AuthResponse, LoginPayload, RegisterPayload, UserProfile, UserRole } from '../types/auth'

interface AuthContextValue {
  user: UserProfile | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (payload: LoginPayload) => Promise<UserProfile>
  register: (payload: RegisterPayload) => Promise<UserProfile>
  logout: () => void
  refreshProfile: () => Promise<UserProfile | null>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function getDefaultRouteForRole(role: UserRole): string {
  switch (role) {
    case 'ADMIN':
      return '/admin'
    case 'RECIPIENT':
    case 'CHARITY_ORG':
      return '/profile'
    case 'DONOR':
    default:
      return '/'
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const refreshProfile = useCallback(async (): Promise<UserProfile | null> => {
    const token = tokenStorage.getAccessToken()
    if (!token) {
      setUser(null)
      return null
    }
    try {
      const res = await api.get<UserProfile>('/auth/me')
      setUser(res.data)
      return res.data
    } catch {
      tokenStorage.clear()
      setUser(null)
      return null
    }
  }, [])

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        await refreshProfile()
      } finally {
        if (active) setIsLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [refreshProfile])

  const login = useCallback(async (payload: LoginPayload): Promise<UserProfile> => {
    const res = await api.post<AuthResponse>('/auth/login', payload)
    tokenStorage.setTokens(res.data.accessToken, res.data.refreshToken)
    setUser(res.data.user)
    return res.data.user
  }, [])

  const register = useCallback(async (payload: RegisterPayload): Promise<UserProfile> => {
    const res = await api.post<AuthResponse>('/auth/register', payload)
    tokenStorage.setTokens(res.data.accessToken, res.data.refreshToken)
    setUser(res.data.user)
    return res.data.user
  }, [])

  const logout = useCallback(() => {
    tokenStorage.clear()
    setUser(null)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      refreshProfile,
    }),
    [user, isLoading, login, register, logout, refreshProfile]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
