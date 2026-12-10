import { type UseQueryResult, useQuery } from "@tanstack/react-query"
import { type ActiveFilter, activeQueryParam } from "@/lib/active-filter"
import { api } from "@/lib/axios"
import type { Supplier } from "../interfaces"

function fetchSuppliers(filter: ActiveFilter): Promise<Supplier[]> {
  return api
    .get<Supplier[]>("/suppliers", { params: { active: activeQueryParam(filter) } })
    .then((res) => res.data)
}

export type FetchSuppliersQueryResult = UseQueryResult<Supplier[], Error>

/** Padrão: só ativos (seletores). As listas passam o filtro da tela (P49). */
export function useSuppliers(filter: ActiveFilter = "active"): FetchSuppliersQueryResult {
  return useQuery({
    queryKey: ["suppliers", filter],
    queryFn: () => fetchSuppliers(filter),
  })
}
