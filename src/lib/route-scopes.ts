import type { Scope } from "@/lib/scopes"

/**
 * Scopes que liberam cada área do painel (basta um deles). É a mesma regra
 * que a API aplica às rotas de leitura (P41): o menu esconde e a página
 * bloqueia o que a API responderia com 403.
 */
const ROUTE_SCOPES: { prefix: string; scopes: Scope[] }[] = [
  // F36 (PROD-04): telas de criação pedem a permissão de criar, antes da
  // regra da área (que só pede leitura).
  { prefix: "/proposals/new", scopes: ["proposals:create"] },
  { prefix: "/clients/new", scopes: ["clients:create"] },
  { prefix: "/products/new", scopes: ["products:create"] },
  { prefix: "/suppliers/new", scopes: ["suppliers:create"] },
  { prefix: "/operators/new", scopes: ["operators:create"] },
  { prefix: "/roles/new", scopes: ["roles:create"] },
  { prefix: "/proposals", scopes: ["proposals:read"] },
  { prefix: "/clients", scopes: ["clients:read"] },
  { prefix: "/partners", scopes: ["clients:read"] },
  { prefix: "/leads", scopes: ["leads:read"] },
  { prefix: "/products", scopes: ["products:read"] },
  { prefix: "/suppliers", scopes: ["suppliers:read"] },
  { prefix: "/operators", scopes: ["operators:read"] },
  { prefix: "/classifications", scopes: ["clients:read"] },
  { prefix: "/users", scopes: ["users:read"] },
  { prefix: "/roles", scopes: ["roles:read"] },
  { prefix: "/", scopes: ["proposals:read", "clients:read"] },
]

export function routeScopes(pathname: string): Scope[] {
  const match = ROUTE_SCOPES.find(({ prefix }) =>
    prefix === "/" ? true : pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
  return match?.scopes ?? []
}
