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

/** F60: Link 2 enviado ao contato do Link 1. */
export interface RegistrationLinkResult {
  url: string
  sentAt: string | null
  /** O WhatsApp aceitou a mensagem. */
  sent: boolean
}

/** Parceiro criado (contato com CPF/CNPJ) ou Link 2 enviado (contato do Link 1). */
export interface ApprovalResult {
  client: { id: string; code: string; name: string } | null
  registration: RegistrationLinkResult | null
}

interface ApprovePartnerVariables {
  leadId: string
  input: ApprovePartnerInput
}

/**
 * F30/F60: "Aprovar como parceiro". Com CPF/CNPJ, cria o parceiro; sem
 * (Link 1), manda o Link 2 pelo WhatsApp.
 */
export function useApprovePartner(): UseMutationResult<
  ApprovalResult,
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

/** F60: "Reenviar Link 2": código novo, o anterior deixa de valer. */
export function useResendRegistration(): UseMutationResult<RegistrationLinkResult, Error, string> {
  const queryClient: QueryClient = useQueryClient()
  return useMutation({
    mutationFn: (leadId: string) =>
      api
        .post<RegistrationLinkResult>(`/leads/${leadId}/registration-link`)
        .then((res) => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leads"] })
    },
  })
}
