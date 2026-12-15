"use client"

import { cn } from "cn"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef } from "react"

export interface PageTabItem {
  label: string
  /** Rota da aba. Quando informada, a aba vira link e fica ativa pela URL. */
  href?: string
  /** Identificador da aba, para abas controladas por estado (sem rota). */
  value?: string
}

interface PageTabsProps {
  items: PageTabItem[]
  /** Aba ativa (pelo `value`) quando as abas não usam rota. */
  value?: string
  onValueChange?: (value: string) => void
  /** `page`: abas da página, com linha cinza embaixo. `inline`: filtros dentro de um card. */
  variant?: "page" | "inline"
  className?: string
  "aria-label"?: string
}

/** Figma: Abas (`Aba / …`) — 40 px de altura, 24 px entre abas, sublinhado verde na ativa. */
export function PageTabs({
  items,
  value,
  onValueChange,
  variant = "page",
  className,
  "aria-label": ariaLabel,
}: PageTabsProps) {
  const pathname = usePathname()
  // A aba mais específica vence (/products/line-order não acende /products).
  const activeHref = items
    .map((item) => item.href)
    .filter(
      (href): href is string => !!href && (pathname === href || pathname.startsWith(`${href}/`)),
    )
    .sort((a, b) => b.length - a.length)[0]
  const listRef = useRef<HTMLDivElement>(null)

  // No celular as abas rolam de lado: quando a aba ativa muda por fora (ex.: um botão
  // "Enviar documentos"), traz ela para a área visível, só na horizontal.
  useEffect(() => {
    const list = listRef.current
    const active = list?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (!list || !active) return
    const start =
      active.getBoundingClientRect().left - list.getBoundingClientRect().left + list.scrollLeft
    const end = start + active.offsetWidth
    if (start < list.scrollLeft) list.scrollLeft = start
    else if (end > list.scrollLeft + list.clientWidth) list.scrollLeft = end - list.clientWidth
  }, [value, pathname])

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "flex items-end gap-6 overflow-x-auto overflow-y-hidden",
        variant === "page" ? "border-b border-border-subtle" : "gap-8",
        className,
      )}
    >
      {items.map((item) => {
        const key = item.href ?? item.value ?? item.label
        const isActive = item.href ? item.href === activeHref : item.value === value

        const classes = cn(
          "relative -mb-px flex h-10 shrink-0 items-center px-1 text-sm whitespace-nowrap transition-colors",
          variant === "inline" && "h-9",
          isActive
            ? "font-semibold text-text-primary"
            : "font-medium text-text-secondary hover:text-text-primary",
        )
        const underline = isActive ? (
          <span
            aria-hidden
            className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-brand-primary"
          />
        ) : null

        if (item.href) {
          return (
            <Link
              key={key}
              href={item.href}
              role="tab"
              aria-selected={isActive}
              aria-current={isActive ? "page" : undefined}
              className={classes}
            >
              {item.label}
              {underline}
            </Link>
          )
        }

        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => item.value && onValueChange?.(item.value)}
            className={classes}
          >
            {item.label}
            {underline}
          </button>
        )
      })}
    </div>
  )
}
