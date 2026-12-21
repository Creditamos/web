"use client"

import { type ReactNode, useMemo } from "react"
import { useAuth } from "@/providers/auth.provider"

/**
 * Catálogo de scopes espelhado no seeder `02-scopes.seeder.ts` do backend.
 * O formato é `{recurso}:{ação}` — ex.: `clients:read`.
 *
 * Os scopes efetivos do usuário vêm da API (`/auth/me` → `scopes`), que
 * também os exige em cada rota (P41). A UI apenas esconde o que a API negaria.
 */
export const SCOPE_CATALOG = {
  clients: ["read", "create", "update", "delete", "release"],
  proposals: ["read", "create", "update", "delete", "approve", "reject"],
  suppliers: ["read", "create", "update", "delete"],
  operators: ["read", "create", "update", "delete"],
  products: ["read", "create", "update", "delete"],
  users: ["read", "create", "update", "delete"],
  roles: ["read", "create", "update", "delete"],
  leads: ["read", "update"],
  whatsapp: ["manage"],
} as const

type CatalogScope<R extends keyof typeof SCOPE_CATALOG> =
  `${R}:${(typeof SCOPE_CATALOG)[R][number]}`

export type ScopeResource = keyof typeof SCOPE_CATALOG
export type Scope = { [R in ScopeResource]: CatalogScope<R> }[ScopeResource]

export function hasScope(scopes: readonly string[], scope: Scope): boolean {
  return scopes.includes(scope)
}

export function useUserScopes(): readonly string[] {
  const { admin } = useAuth()
  return useMemo(() => admin?.scopes ?? [], [admin])
}

/** `has(a, b)` é verdadeiro se o usuário tiver pelo menos um dos scopes. */
export function useHasScope(): (...scopes: Scope[]) => boolean {
  const userScopes = useUserScopes()
  return (...scopes: Scope[]) => scopes.some((scope) => hasScope(userScopes, scope))
}

interface CanProps {
  /** Um scope, ou vários (basta ter um deles). */
  scope: Scope | Scope[]
  children: ReactNode
  fallback?: ReactNode
}

export function Can({ scope, children, fallback = null }: CanProps): ReactNode {
  const has = useHasScope()
  return has(...(Array.isArray(scope) ? scope : [scope])) ? children : fallback
}
