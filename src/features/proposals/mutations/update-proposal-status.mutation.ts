import {
  type QueryClient,
  type UseMutationResult,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import { api } from "@/lib/axios"
import type { CreditProposal, ProposalStatusEnum } from "../interfaces/credit-proposal.interface"

export type UpdateProposalStatusVariables = {
  id: string
  status: ProposalStatusEnum
  /** F16: valor aprovado, na etapa "Aprovada". */
  approvedAmount?: number
  /** F16: lista de documentos, na etapa "Documentos pendentes". */
  documents?: string
}

function updateProposalStatus({
  id,
  status,
  approvedAmount,
  documents,
}: UpdateProposalStatusVariables): Promise<CreditProposal> {
  return api
    .put<CreditProposal>(`/proposals/${id}/status`, {
      status,
      ...(approvedAmount !== undefined ? { approved_amount: approvedAmount } : {}),
      ...(documents ? { documents } : {}),
    })
    .then((res) => res.data)
}

export type UpdateProposalStatusMutationResult = UseMutationResult<
  CreditProposal,
  Error,
  UpdateProposalStatusVariables
>

export function useUpdateProposalStatus(): UpdateProposalStatusMutationResult {
  const queryClient: QueryClient = useQueryClient()

  return useMutation({
    mutationFn: updateProposalStatus,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["proposals"] })
    },
  })
}
