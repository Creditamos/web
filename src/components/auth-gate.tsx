"use client"

import { type ReactNode, useEffect } from "react"
import { Loading } from "@/components/loading"
import { useAuth } from "@/providers/auth.provider"

/**
 * Só mostra o painel depois que `/auth/me` confirmou a sessão. Cobre o cookie
 * que existe mas expirou (o `proxy.ts` só vê se ele existe): sem isto a barra
 * lateral piscava antes de ir para o login.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const { admin, loading } = useAuth()

  useEffect(() => {
    if (loading || admin) return
    const { pathname, search } = window.location
    window.location.replace(`/login?next=${encodeURIComponent(`${pathname}${search}`)}`)
  }, [admin, loading])

  if (loading || !admin) return <Loading className="min-h-screen py-0" />
  return children
}
