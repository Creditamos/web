import { type UseQueryResult, useQuery } from "@tanstack/react-query"
import { type ActiveFilter, activeQueryParam } from "@/lib/active-filter"
import { api } from "@/lib/axios"
import type { Client } from "../interfaces/client.interface"

function fetchClients(filter: ActiveFilter): Promise<Client[]> {
  return api
    .get<Client[]>("/clients", { params: { active: activeQueryParam(filter) } })
    .then((res) => res.data)
}

export type FetchClientsQueryResult = UseQueryResult<Client[], Error>

/** Padrão: só ativos (seletores). As listas passam o filtro da tela (P49). */
export function useClients(filter: ActiveFilter = "active"): FetchClientsQueryResult {
  return useQuery({
    queryKey: ["clients", filter],
    queryFn: () => fetchClients(filter),
  })
}
