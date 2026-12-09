"use client"

import { usePathname, useRouter } from "next/navigation"
import { type ReactNode, useEffect } from "react"
import { EmptyState } from "@/components/empty-state"
import { Loading } from "@/components/loading"
import { useFirstAllowedHref } from "@/components/Sidebar/sidebar-nav"
import { routeScopes } from "@/lib/route-scopes"
import { useHasScope } from "@/lib/scopes"
import { useAuth } from "@/providers/auth.provider"

/**
 * P41: bloqueia a tela quando o usuário não tem permissão para ela (a API
 * responderia 403). No Painel inicial, leva à primeira tela permitida.
 */
export function RouteGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { admin, loading } = useAuth()
  const has = useHasScope()
  const firstAllowed = useFirstAllowedHref()
  const allowed = has(...routeScopes(pathname))
  const redirectTo = !allowed && pathname === "/" ? firstAllowed : null

  useEffect(() => {
    if (redirectTo) router.replace(redirectTo)
  }, [redirectTo, router])

  if (loading || !admin || redirectTo) return <Loading />
  if (allowed) return children

  return (
    <EmptyState
      className="mt-6"
      title="Você não tem acesso a esta tela"
      description="Seu perfil não inclui esta permissão. Se precisar dela, fale com um administrador."
    />
  )
}
