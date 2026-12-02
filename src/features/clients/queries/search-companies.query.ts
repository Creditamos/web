import { keepPreviousData, type UseQueryResult, useQuery } from "@tanstack/react-query"
import { api } from "@/lib/axios"

/** Empresa (PJ ativa) para o seletor "Empresa" do modal Nova proposta. */
export interface CompanyOption {
  id: string
  name: string
  documentNumber: string
}

function searchCompanies(query: string): Promise<CompanyOption[]> {
  return api
    .get<CompanyOption[]>("/clients/companies", { params: { q: query || undefined } })
    .then((res) => res.data)
}

export type SearchCompaniesQueryResult = UseQueryResult<CompanyOption[], Error>

/** Busca no servidor (P32): no lugar de baixar todos os clientes para filtrar as empresas no front. */
export function useCompanySearch(query: string, enabled = true): SearchCompaniesQueryResult {
  return useQuery({
    queryKey: ["clients", "companies", query],
    queryFn: () => searchCompanies(query),
    enabled,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  })
}
