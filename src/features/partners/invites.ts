import {
  type UseMutationResult,
  type UseQueryResult,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { api } from "@/lib/axios"

/** Números de uma versão do link (ou do convite todo). */
export interface InviteMetrics {
  opens: number
  expiredOpens: number
  signups: number
  approved: number
}

export interface InviteLinkVersion extends InviteMetrics {
  id: string
  token: string
  url: string
  status: "ACTIVE" | "REVOKED"
  createdBy: string | null
  createdAt: string
  revokedAt: string | null
}

/** F30/F31: link de convite de um parceiro (`partnerId`) ou da Creditamos (`null`). */
export interface InviteSummary {
  partnerId: string | null
  current: InviteLinkVersion | null
  /** Quantas vezes o link foi gerado ou renovado. */
  generated: number
  totals: InviteMetrics
  versions: InviteLinkVersion[]
}

function invitePath(partnerId: string | null): string {
  return partnerId ? `/partners/${partnerId}/invite` : "/invites/creditamos"
}

export function useInvite(partnerId: string | null): UseQueryResult<InviteSummary, Error> {
  return useQuery({
    queryKey: ["invites", partnerId ?? "creditamos"],
    queryFn: () => api.get<InviteSummary>(invitePath(partnerId)).then((res) => res.data),
  })
}

/** Gera o link ou um novo; o anterior para de valer. */
export function useRenewInvite(
  partnerId: string | null,
): UseMutationResult<InviteSummary, Error, void> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => api.post<InviteSummary>(invitePath(partnerId)).then((res) => res.data),
    onSuccess: (data) => {
      queryClient.setQueryData(["invites", partnerId ?? "creditamos"], data)
    },
  })
}

/** Mensagem pronta para mandar o link pelo WhatsApp. */
export function inviteMessage(url: string, inviterName: string | null): string {
  return inviterName
    ? `Olá! Sou parceiro da Creditamos e quero convidar você para a minha rede. Com a Creditamos você indica financiamentos pelo WhatsApp e acompanha cada proposta. Se apresente por aqui, leva um minuto: ${url}`
    : `Olá! A Creditamos convida você para ser nosso parceiro: indique financiamentos pelo WhatsApp e acompanhe cada proposta. Se apresente por aqui, leva um minuto: ${url}`
}
