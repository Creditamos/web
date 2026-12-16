import { type UseQueryResult, useQuery } from "@tanstack/react-query"
import { api } from "@/lib/axios"
import type { Lead, LeadDetail, LeadKind, LeadStatus } from "../interfaces"

interface LeadFilters {
  kind?: LeadKind
  status?: LeadStatus
  /** Id do parceiro, `creditamos` (convite da Creditamos) ou `any` (qualquer convite). */
  inviter?: string
}

function fetchLeads(filters: LeadFilters): Promise<Lead[]> {
  return api.get<Lead[]>("/leads", { params: filters }).then((res) => res.data)
}

export type FetchLeadsQueryResult = UseQueryResult<Lead[], Error>

export function useLeads(filters: LeadFilters = {}): FetchLeadsQueryResult {
  return useQuery({
    queryKey: ["leads", filters],
    queryFn: () => fetchLeads(filters),
  })
}

export function useLead(id: string | null): UseQueryResult<LeadDetail, Error> {
  return useQuery({
    queryKey: ["leads", "detail", id],
    queryFn: () => api.get<LeadDetail>(`/leads/${id}`).then((res) => res.data),
    enabled: Boolean(id),
  })
}
