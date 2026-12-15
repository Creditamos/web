import { type UseQueryResult, useQuery } from "@tanstack/react-query"
import { api } from "@/lib/axios"
import type { ProposalEvidence } from "../interfaces/credit-proposal.interface"

function fetchEvidence(id: string): Promise<ProposalEvidence> {
  return api.get<ProposalEvidence>(`/proposals/${id}/evidence`).then((res) => res.data)
}

/** F10: comprovantes da proposta (termos aceitos, números e conversa). */
export function useProposalEvidence(id: string): UseQueryResult<ProposalEvidence, Error> {
  return useQuery({
    queryKey: ["proposals", id, "evidence"],
    queryFn: () => fetchEvidence(id),
    enabled: !!id,
  })
}
