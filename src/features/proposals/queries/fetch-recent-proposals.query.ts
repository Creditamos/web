import { type UseQueryResult, useQuery } from "@tanstack/react-query"
import { api } from "@/lib/axios"
import type { CreditProposal } from "../interfaces/credit-proposal.interface"

function fetchRecentProposals(limit: number, status?: string): Promise<CreditProposal[]> {
  return api
    .get<CreditProposal[]>("/proposals", { params: { limit, status } })
    .then((res) => res.data)
}

/**
 * Propostas mais recentes: a API ordena por `createdAt`, da mais nova para a mais antiga (P19).
 * `status` aceita um ou vários status separados por vírgula.
 */
export function useRecentProposals(
  limit: number,
  status?: string,
  enabled = true,
): UseQueryResult<CreditProposal[], Error> {
  return useQuery({
    queryKey: ["proposals", "recent", { limit, status }],
    queryFn: () => fetchRecentProposals(limit, status),
    enabled,
  })
}
