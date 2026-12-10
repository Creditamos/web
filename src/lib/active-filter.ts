import { useUrlFilter } from "@/hooks/use-url-filter.hook"

/** Filtro Todos / Ativos / Inativos das listas (P49), guardado na URL (`?situacao=`). */
export type ActiveFilter = "all" | "active" | "inactive"

export const ACTIVE_FILTER_OPTIONS: Array<{ value: ActiveFilter; label: string }> = [
  { value: "all", label: "Todos" },
  { value: "active", label: "Ativos" },
  { value: "inactive", label: "Inativos" },
]

export function useActiveFilter(
  initial: ActiveFilter = "active",
): [ActiveFilter, (value: string) => void] {
  const [value, setValue] = useUrlFilter("situacao", initial)
  const filter: ActiveFilter = (["all", "active", "inactive"] as const).includes(
    value as ActiveFilter,
  )
    ? (value as ActiveFilter)
    : initial
  return [filter, setValue]
}

/** Valor do parâmetro `?active=` da API: `all`, `true` ou `false`. */
export function activeQueryParam(filter: ActiveFilter): string {
  return filter === "all" ? "all" : String(filter === "active")
}

export function matchesActiveFilter(
  item: { isActive?: boolean | null },
  filter: ActiveFilter,
): boolean {
  if (filter === "all") return true
  return (item.isActive !== false) === (filter === "active")
}
