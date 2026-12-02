"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"
import type { ClientTableState, SortDirection } from "@/hooks/use-client-table.hook"
import { useDebouncedValue } from "@/hooks/use-debounced-value.hook"

/**
 * Mesmo contrato do `useClientTableState`, mas com busca, ordenação e página na URL
 * (`?q=&sort=&dir=&page=`): recarregar a página ou compartilhar o link mantém o estado.
 * A busca responde na hora na tela e é gravada na URL depois de 300 ms sem digitar.
 * Precisa estar dentro de um `<Suspense>` (o layout do painel já tem).
 */
export function useUrlTableState(initial: Partial<ClientTableState> = {}): {
  state: ClientTableState
  setSearch: (search: string) => void
  toggleSort: (key: string) => void
  setPage: (page: number) => void
} {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const defaultSortKey = initial.sortKey ?? null
  const defaultDirection: SortDirection = initial.sortDirection ?? "asc"

  const urlSearch = searchParams.get("q") ?? ""
  const sortKey = searchParams.get("sort") ?? defaultSortKey
  const sortDirection = (searchParams.get("dir") as SortDirection | null) ?? defaultDirection
  const page = Math.max(1, Number(searchParams.get("page")) || 1)

  const [search, setSearchState] = useState(urlSearch)
  const debouncedSearch = useDebouncedValue(search, 300)

  const update = useCallback(
    (changes: Record<string, string | null>) => {
      const params = new URLSearchParams(window.location.search)
      for (const [key, value] of Object.entries(changes)) {
        if (value === null || value === "") params.delete(key)
        else params.set(key, value)
      }
      const query = params.toString()
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
    },
    [router, pathname],
  )

  // Grava a busca na URL só quando o texto para de mudar.
  const lastWritten = useRef(urlSearch)
  useEffect(() => {
    if (debouncedSearch === lastWritten.current) return
    lastWritten.current = debouncedSearch
    update({ q: debouncedSearch || null, page: null })
  }, [debouncedSearch, update])

  // Voltar/avançar no navegador: o campo acompanha a URL.
  useEffect(() => {
    if (urlSearch !== lastWritten.current) {
      lastWritten.current = urlSearch
      setSearchState(urlSearch)
    }
  }, [urlSearch])

  const setSearch = useCallback((value: string) => setSearchState(value), [])

  const setPage = useCallback(
    (next: number) => update({ page: next > 1 ? String(next) : null }),
    [update],
  )

  const toggleSort = useCallback(
    (key: string) => {
      const nextDirection: SortDirection =
        sortKey === key ? (sortDirection === "asc" ? "desc" : "asc") : "asc"
      const isDefault = key === defaultSortKey && nextDirection === defaultDirection
      update({
        sort: isDefault ? null : key,
        dir: isDefault ? null : nextDirection,
        page: null,
      })
    },
    [sortKey, sortDirection, defaultSortKey, defaultDirection, update],
  )

  return {
    // A lista filtra pelo texto digitado (resposta imediata); a URL recebe o valor com debounce.
    state: { search, sortKey, sortDirection, page },
    setSearch,
    toggleSort,
    setPage,
  }
}
