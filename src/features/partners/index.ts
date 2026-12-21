import {
  type UseMutationResult,
  type UseQueryResult,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import type { ProposalStatusEnum } from "@/features/proposals"
import { type ActiveFilter, activeQueryParam } from "@/lib/active-filter"
import { api } from "@/lib/axios"

export * from "./invites"

/** F29: parceiro (quem indica), com a rede e as indicações. */
export interface Partner {
  id: string
  code: string
  name: string
  personType: "INDIVIDUAL" | "CORPORATE"
  documentNumber: string
  /** WhatsApp do cadastro: o bot reconhece o parceiro por ele. */
  phone: string | null
  email: string | null
  isActive: boolean
  createdAt: string
  type: { code: string; name: string } | null
  /** `isPartner` falso: o representante não é parceiro (abre em Clientes). */
  representative: { id: string; name: string; isPartner: boolean } | null
  productLines: { code: string; name: string }[]
  /** Parceiros ativos que têm este como representante. */
  networkCount: number
  indicationsTotal: number
  indicationsMonth: number
  lastIndicationAt: string | null
  /** F30: cadastros recebidos pelo link de convite. */
  inviteSignups: number
  /** F30: desses cadastros, quantos viraram parceiros. */
  inviteApproved: number
}

export interface PartnerIndication {
  id: string
  code: number | null
  clientName: string
  lineName: string | null
  status: ProposalStatusEnum
  requestedAmount: string
  health: boolean
  createdAt: string
}

export function usePartners(filter: ActiveFilter = "active"): UseQueryResult<Partner[], Error> {
  return useQuery({
    queryKey: ["partners", filter],
    queryFn: () =>
      api
        .get<Partner[]>("/partners", { params: { active: activeQueryParam(filter) } })
        .then((res) => res.data),
  })
}

export function usePartner(id: string): UseQueryResult<Partner, Error> {
  return useQuery({
    queryKey: ["partners", "detail", id],
    queryFn: () => api.get<Partner>(`/partners/${id}`).then((res) => res.data),
  })
}

export function usePartnerIndications(id: string): UseQueryResult<PartnerIndication[], Error> {
  return useQuery({
    queryKey: ["partners", "indications", id],
    queryFn: () =>
      api.get<PartnerIndication[]>(`/partners/${id}/indications`).then((res) => res.data),
  })
}

/** F54/F55: CPF ou CNPJ já cadastrado que o parceiro tentou indicar. */
export interface BlockedIndication {
  document: string
  attempts: number
  lastAt: string
  /** Null quando o cadastro foi desativado: não há o que liberar. */
  client: { id: string; name: string; isPartner: boolean; agentName: string | null } | null
  /** A última liberação deste cliente para o parceiro. */
  release: {
    id: string
    at: string
    by: string | null
    transferred: boolean
    usedAt: string | null
    proposalId: string | null
  } | null
}

/** F54: conversa do parceiro com o bot e sinais para o gestor conferir. */
export interface PartnerBotActivity {
  messages: { id: string; at: string; direction: "IN" | "OUT"; text: string }[]
  /** CPF/CNPJ que ele tentou indicar e já tinha cadastro. */
  blocked: BlockedIndication[]
  /** Telefone usado em mais de um cliente, ou igual ao do próprio parceiro. */
  phones: { phone: string; clients: string[]; ownPhone: boolean }[]
}

export function usePartnerBotActivity(id: string): UseQueryResult<PartnerBotActivity, Error> {
  return useQuery({
    queryKey: ["partners", "bot-activity", id],
    queryFn: () =>
      api.get<PartnerBotActivity>(`/partners/${id}/bot-activity`).then((res) => res.data),
  })
}

/** F55: libera uma indicação; `transfer` passa o cliente para a rede do parceiro. */
export function useReleaseIndication(
  partnerId: string,
): UseMutationResult<
  { id: string; notified: boolean },
  Error,
  { document: string; transfer: boolean }
> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input) =>
      api
        .post<{ id: string; notified: boolean }>(`/partners/${partnerId}/releases`, input)
        .then((res) => res.data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["partners"] })
      void queryClient.invalidateQueries({ queryKey: ["clients"] })
    },
  })
}

/** F55: desfaz uma liberação ainda não usada. */
export function useCancelRelease(partnerId: string): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (releaseId) => {
      await api.delete(`/partners/${partnerId}/releases/${releaseId}`)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["partners"] }),
  })
}

/** Página do representante: a de parceiro, ou a de cliente quando ele não é parceiro. */
export function representativeHref(representative: NonNullable<Partner["representative"]>): string {
  return representative.isPartner
    ? `/partners/${representative.id}`
    : `/clients/${representative.id}`
}

/** Tipo do parceiro sem o "Parceiro" repetido: "Representante", "Consultor"… */
export function partnerTypeLabel(partner: Pick<Partner, "type">): string {
  if (!partner.type) return "Sem tipo"
  return partner.type.name.replace(/^Parceiro\s+/i, "")
}

/** Parceiros de cada representante, para a visão em árvore. */
export function partnerChildren(partners: Partner[]): Map<string, Partner[]> {
  const children = new Map<string, Partner[]>()
  for (const partner of partners) {
    const parent = partner.representative?.id
    if (!parent) continue
    const list = children.get(parent) ?? []
    list.push(partner)
    children.set(parent, list)
  }
  for (const list of children.values()) list.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
  return children
}

/** Raízes da árvore: quem não tem representante na lista (ou o dele está inativo). */
export function partnerRoots(partners: Partner[]): Partner[] {
  const ids = new Set(partners.map((p) => p.id))
  return partners
    .filter((p) => !p.representative || !ids.has(p.representative.id))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
}

/** Total de parceiros abaixo de um parceiro, em todos os níveis. */
export function networkSize(
  id: string,
  children: Map<string, Partner[]>,
  seen = new Set<string>(),
): number {
  seen.add(id)
  let total = 0
  for (const child of children.get(id) ?? []) {
    if (seen.has(child.id)) continue
    total += 1 + networkSize(child.id, children, seen)
  }
  return total
}
