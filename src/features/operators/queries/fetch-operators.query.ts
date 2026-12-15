import { type UseQueryResult, useQuery } from "@tanstack/react-query"
import { api } from "@/lib/axios"
import type { Operator, SupplierCoverage } from "../interfaces"

function fetchOperators(active?: boolean, productId?: string): Promise<Operator[]> {
  const params = new URLSearchParams()
  if (active !== undefined) params.set("active", String(active))
  if (productId) params.set("product_id", productId)
  const query: string = params.size ? `?${params}` : ""
  return api.get<Operator[]>(`/operators${query}`).then((res) => res.data)
}

export type FetchOperatorsQueryResult = UseQueryResult<Operator[], Error>

export function useOperators(active?: boolean, productId?: string): FetchOperatorsQueryResult {
  return useQuery({
    queryKey: ["operators", active === undefined ? "all" : active, productId ?? "any"],
    queryFn: () => fetchOperators(active, productId),
  })
}

/** F06: DDDs sem operador por banco e produto, e bancos sem operador padrão. */
export function useOperatorCoverage(enabled = true): UseQueryResult<SupplierCoverage[], Error> {
  return useQuery({
    queryKey: ["operators", "coverage"],
    queryFn: () => api.get<SupplierCoverage[]>("/operators/coverage").then((res) => res.data),
    enabled,
  })
}
