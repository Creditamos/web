"use client"

import { createContext, type JSX, useCallback, useContext, useEffect, useState } from "react"
import { api } from "@/lib/axios"

export interface AdminInfo {
  id: string
  email: string
  name: string
  roleNames: string[]
  /** Permissões efetivas (`recurso:ação`) das roles ativas do usuário. */
  scopes: string[]
  lastLoginAt: string | null
  /** URL da foto do usuário; `null` mostra as iniciais. */
  avatarUrl: string | null
}

interface AuthContextValue {
  admin: AdminInfo | null
  loading: boolean
  logout: () => Promise<void>
  refresh: () => Promise<void>
  /** Troca a foto do usuário logado (JPG, PNG ou WEBP, até 2 MB). */
  uploadAvatar: (file: File) => Promise<void>
  removeAvatar: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}

export function AuthProvider({ children }: { children: React.ReactNode }): JSX.Element {
  const [admin, setAdmin] = useState<AdminInfo | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchMe = useCallback(async () => {
    try {
      const { data } = await api.get<AdminInfo>("/auth/me")
      setAdmin(data)
    } catch {
      setAdmin(null)
    }
  }, [])

  useEffect(() => {
    fetchMe().finally(() => setLoading(false))
  }, [fetchMe])

  const logout = useCallback(async () => {
    await api.post("/auth/logout").catch(() => {})
    // Sem `setAdmin(null)`: o AuthGate redirecionaria de novo, com `?next=`.
    window.location.href = "/login"
  }, [])

  const refresh = useCallback(async () => {
    await fetchMe()
  }, [fetchMe])

  const uploadAvatar = useCallback(async (file: File) => {
    const formData = new FormData()
    formData.append("file", file)
    const { data } = await api.post<AdminInfo>("/auth/me/avatar", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    })
    setAdmin(data)
  }, [])

  const removeAvatar = useCallback(async () => {
    const { data } = await api.delete<AdminInfo>("/auth/me/avatar")
    setAdmin(data)
  }, [])

  return (
    <AuthContext.Provider value={{ admin, loading, logout, refresh, uploadAvatar, removeAvatar }}>
      {children}
    </AuthContext.Provider>
  )
}
