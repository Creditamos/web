"use client"

import { PageTabs } from "@/components/page-tabs"
import { routeScopes } from "@/lib/route-scopes"
import { useHasScope } from "@/lib/scopes"

// Figma: telas com abas. Cada aba continua sendo uma rota própria (link direto).
const SECTIONS = {
  "products-partners": [
    { label: "Produtos", href: "/products" },
    { label: "Ordem dos bancos", href: "/products/line-order" },
    { label: "Fornecedores", href: "/suppliers" },
    { label: "Operadores", href: "/operators" },
  ],
  "team-access": [
    { label: "Usuários", href: "/users" },
    { label: "Perfis & Acessos", href: "/roles" },
  ],
} as const

export function SectionTabs({ section }: { section: keyof typeof SECTIONS }) {
  const has = useHasScope()
  // P41: só as abas que o usuário pode abrir.
  const items = SECTIONS[section].filter((item) => has(...routeScopes(item.href)))
  return <PageTabs items={items} aria-label="Seções" />
}
