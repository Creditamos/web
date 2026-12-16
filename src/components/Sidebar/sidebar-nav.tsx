"use client"

import { cn } from "cn"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { Sidebar as SidebarPrimitive } from "@/components/SidebarPrimitives"
import { useLeadNewCount } from "@/features/leads"
import { routeScopes } from "@/lib/route-scopes"
import { useHasScope } from "@/lib/scopes"

interface NavLink {
  /** Destinos possíveis, em ordem: o link leva ao primeiro que o usuário pode abrir. */
  hrefs: string[]
  label: string
  prefixes: string[]
  /** Mostra quantos contatos do site ainda não foram atendidos. */
  badge?: "leads"
}

function matches(pathname: string, prefixes: string[]): boolean {
  return prefixes.some((prefix) =>
    prefix === "/" ? pathname === "/" : pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

// Figma: Painel Creditamos › Sidebar — dois grupos separados por uma linha divisória.
const groups: NavLink[][] = [
  [
    { hrefs: ["/"], label: "Painel", prefixes: ["/"] },
    { hrefs: ["/proposals"], label: "Propostas", prefixes: ["/proposals"] },
    { hrefs: ["/clients"], label: "Clientes", prefixes: ["/clients"] },
    // F29: quem indica, separado dos clientes e dos bancos.
    { hrefs: ["/partners"], label: "Parceiros", prefixes: ["/partners"] },
    { hrefs: ["/leads"], label: "Contatos", prefixes: ["/leads"], badge: "leads" },
  ],
  [
    {
      hrefs: ["/products", "/suppliers", "/operators"],
      label: "Produtos & Bancos",
      prefixes: ["/products", "/suppliers", "/operators"],
    },
    { hrefs: ["/classifications"], label: "Classificações", prefixes: ["/classifications"] },
    { hrefs: ["/users", "/roles"], label: "Equipe & Acessos", prefixes: ["/users", "/roles"] },
  ],
]

/** P41: primeiro destino do item que o usuário pode abrir (ou `null`, e o item some). */
function useAllowedHref(): (link: NavLink) => string | null {
  const has = useHasScope()
  return (link) => link.hrefs.find((href) => has(...routeScopes(href))) ?? null
}

/** Primeira tela do menu que o usuário pode abrir (destino quando o Painel é negado). */
export function useFirstAllowedHref(): string | null {
  const allowedHref = useAllowedHref()
  for (const link of groups.flat()) {
    const href = allowedHref(link)
    if (href) return href
  }
  return null
}

export function SidebarNav() {
  const pathname = usePathname()
  const { isMobile, setOpenMobile } = SidebarPrimitive.useSidebar()
  const has = useHasScope()
  const allowedHref = useAllowedHref()
  const { data: newLeads } = useLeadNewCount(has("leads:read"))
  const visibleGroups = groups
    .map((links) =>
      links.flatMap((link) => {
        const href = allowedHref(link)
        return href ? [{ ...link, href }] : []
      }),
    )
    .filter((links) => links.length > 0)

  return (
    <nav className="flex flex-col">
      {visibleGroups.map((links, index) => (
        <div key={links[0].href}>
          {index > 0 ? <div className="my-[26px] h-px bg-sidebar-border" /> : null}
          <SidebarPrimitive.Menu className="gap-[2px] pr-[53px]">
            {links.map(({ href, label, prefixes, badge }) => {
              const isActive = matches(pathname, prefixes)
              return (
                <SidebarPrimitive.MenuItem key={href} className="relative">
                  {isActive ? (
                    <span
                      aria-hidden
                      className="absolute top-0 left-0 h-full w-[5px] rounded-r-[4px] bg-brand-primary"
                    />
                  ) : null}
                  <Link
                    href={href}
                    aria-current={isActive ? "page" : undefined}
                    // Na gaveta (tablet e celular), escolher uma tela fecha o menu.
                    onClick={isMobile ? () => setOpenMobile(false) : undefined}
                    className={cn(
                      "ml-[25px] flex h-12 items-center rounded-[24px] pl-[53px] text-sm font-semibold tracking-[0.3px] text-white transition-colors",
                      isActive ? "bg-brand-primary" : "hover:bg-white/10",
                    )}
                  >
                    {label}
                    {badge && newLeads ? (
                      <span
                        className="ml-auto mr-4 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-[11px] font-bold text-brand-secondary tabular-nums"
                        title={`${newLeads} ${newLeads === 1 ? "contato novo" : "contatos novos"}`}
                      >
                        {newLeads > 99 ? "99+" : newLeads}
                      </span>
                    ) : null}
                  </Link>
                </SidebarPrimitive.MenuItem>
              )
            })}
          </SidebarPrimitive.Menu>
        </div>
      ))}
    </nav>
  )
}
