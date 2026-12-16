import {
  type QueryClient,
  type UseMutationResult,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import { api } from "@/lib/axios"

export interface ApprovePartnerInput {
  subclass_id: string
  person_type?: "INDIVIDUAL" | "CORPORATE"
  document_number?: string
  /** `null`: sem representante. Sem o campo, usa quem convidou. */
  master_agent_id?: string | null
  /** Linhas de produto marcadas na aprovação (D16). */
  product_line_ids?: string[]
}

interface ApprovePartnerVariables {
  leadId: string
  input: ApprovePartnerInput
}

/** F30: "Aprovar como parceiro" — cria o parceiro a partir do contato. */
export function useApprovePartner(): UseMutationResult<
  { id: string; code: string; name: string },
  Error,
  ApprovePartnerVariables
> {
  const queryClient: QueryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ leadId, input }) =>
      api.post(`/leads/${leadId}/approve-partner`, input).then((res) => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leads"] })
      queryClient.invalidateQueries({ queryKey: ["partners"] })
      queryClient.invalidateQueries({ queryKey: ["invites"] })
      queryClient.invalidateQueries({ queryKey: ["clients"] })
    },
  })
}
