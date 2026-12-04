"use client"

import { PageTabs } from "@/components/page-tabs"

// Figma: telas com abas. Cada aba continua sendo uma rota própria (link direto).
const SECTIONS = {
  "products-partners": [
    { label: "Produtos", href: "/products" },
    { label: "Fornecedores", href: "/suppliers" },
    { label: "Operadores", href: "/operators" },
  ],
  "team-access": [
    { label: "Usuários", href: "/users" },
    { label: "Perfis & Acessos", href: "/roles" },
  ],
} as const

export function SectionTabs({ section }: { section: keyof typeof SECTIONS }) {
  return <PageTabs items={[...SECTIONS[section]]} aria-label="Seções" />
}
