"use client"

import { cn } from "cn"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { Sidebar as SidebarPrimitive } from "@/components/SidebarPrimitives"
import { useLeadNewCount } from "@/features/leads"

interface NavLink {
  href: string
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
    { href: "/", label: "Painel", prefixes: ["/"] },
    { href: "/proposals", label: "Propostas", prefixes: ["/proposals"] },
    { href: "/clients", label: "Clientes", prefixes: ["/clients"] },
    { href: "/leads", label: "Contatos", prefixes: ["/leads"], badge: "leads" },
  ],
  [
    {
      href: "/products",
      label: "Produtos & Parceiros",
      prefixes: ["/products", "/suppliers", "/operators"],
    },
    { href: "/classifications", label: "Classificações", prefixes: ["/classifications"] },
    { href: "/users", label: "Equipe & Acessos", prefixes: ["/users", "/roles"] },
  ],
]

export function SidebarNav() {
  const pathname = usePathname()
  const { isMobile, setOpenMobile } = SidebarPrimitive.useSidebar()
  const { data: newLeads } = useLeadNewCount()

  return (
    <nav className="flex flex-col">
      {groups.map((links, index) => (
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
