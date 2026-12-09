import { type UseQueryResult, useQuery } from "@tanstack/react-query"
import { api } from "@/lib/axios"
import type { Lead, LeadKind, LeadStatus } from "../interfaces"

interface LeadFilters {
  kind?: LeadKind
  status?: LeadStatus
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
