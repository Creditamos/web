import { keepPreviousData, type UseQueryResult, useQuery } from "@tanstack/react-query"
import { api } from "@/lib/axios"
import type { Client } from "../interfaces/client.interface"

/** Opção dos seletores de cliente (Empresa, Matriz, Representante). */
export interface ClientOption {
  id: string
  code: string
  name: string
  personType: string
  /** CNPJ (só dígitos) para empresas; `null` para pessoa física. */
  documentNumber: string | null
  subclassName: string | null
}

export interface ClientLookupParams {
  personType?: "CORPORATE" | "INDIVIDUAL"
  /** Só representantes/parceiros (a API amplia para todos se não houver nenhum). */
  partners?: boolean
  /** Id a deixar de fora (o próprio cliente, na edição). */
  exclude?: string
}

function lookupClients(query: string, params: ClientLookupParams): Promise<ClientOption[]> {
  return api
    .get<ClientOption[]>("/clients/lookup", {
      params: {
        q: query || undefined,
        person_type: params.personType,
        partners: params.partners ? "true" : undefined,
        exclude: params.exclude,
      },
    })
    .then((res) => res.data)
}

export type ClientLookupQueryResult = UseQueryResult<ClientOption[], Error>

/** Busca no servidor, no máximo 20 clientes (P32, P38): no lugar de baixar a lista inteira. */
export function useClientLookup(
  query: string,
  params: ClientLookupParams,
  enabled = true,
): ClientLookupQueryResult {
  return useQuery({
    queryKey: ["clients", "lookup", query, params],
    queryFn: () => lookupClients(query, params),
    enabled,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  })
}

function fetchClientDependents(id: string): Promise<Client[]> {
  return api.get<Client[]>(`/clients/${id}/dependents`).then((res) => res.data)
}

/** Aba "Rede": clientes ativos que têm este cliente como matriz ou representante. */
export function useClientDependents(id: string): UseQueryResult<Client[], Error> {
  return useQuery({
    queryKey: ["clients", id, "dependents"],
    queryFn: () => fetchClientDependents(id),
    enabled: !!id,
  })
}
