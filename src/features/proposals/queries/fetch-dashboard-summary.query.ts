import { type UseQueryResult, useQuery } from "@tanstack/react-query"
import { api } from "@/lib/axios"

/** Totais dos cards do Painel, calculados no banco (GET /dashboard/summary). */
export interface DashboardSummary {
  proposals: number
  pending: number
  totalClients: number
  activeClients: number
  approvedCount: number
  /** Decimal em texto, ex.: "5000.00". */
  approvedLimit: string
}

function fetchDashboardSummary(): Promise<DashboardSummary> {
  return api.get<DashboardSummary>("/dashboard/summary").then((res) => res.data)
}

export function useDashboardSummary(): UseQueryResult<DashboardSummary, Error> {
  return useQuery({
    // Prefixo "proposals": invalidado junto quando uma proposta é criada ou muda de status.
    queryKey: ["proposals", "dashboard-summary"],
    queryFn: fetchDashboardSummary,
  })
}
