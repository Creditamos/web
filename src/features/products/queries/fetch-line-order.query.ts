import { type UseQueryResult, useQuery } from "@tanstack/react-query"
import { api } from "@/lib/axios"
import type { ProductLineOrder } from "../interfaces"

function fetchLineOrder(): Promise<ProductLineOrder[]> {
  return api.get<ProductLineOrder[]>("/products/line-order").then((res) => res.data)
}

/** F17: ordem de preferência dos bancos por linha de produto. */
export function useLineOrder(): UseQueryResult<ProductLineOrder[], Error> {
  return useQuery({ queryKey: ["products", "line-order"], queryFn: fetchLineOrder })
}
