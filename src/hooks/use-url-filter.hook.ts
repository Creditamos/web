"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useCallback } from "react"

/**
 * Lê e grava um filtro na query string (ex.: `?status=PENDING`), para que busca e filtros
 * sobrevivam ao recarregar a página e possam ser compartilhados por link.
 * A página que usar este hook precisa estar dentro de um `<Suspense>` (exigência do
 * `useSearchParams` no App Router).
 */
export function useUrlFilter(key: string, defaultValue = ""): [string, (value: string) => void] {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const value = searchParams.get(key) ?? defaultValue

  const setValue = useCallback(
    (next: string) => {
      // Lê a URL atual (não o retrato do render) para não desfazer outra mudança recente.
      const params = new URLSearchParams(window.location.search)
      if (next && next !== defaultValue) params.set(key, next)
      else params.delete(key)
      params.delete("page")
      const query = params.toString()
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
    },
    [router, pathname, key, defaultValue],
  )

  return [value, setValue]
}
