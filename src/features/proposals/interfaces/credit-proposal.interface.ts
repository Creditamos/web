export type ProposalStatusEnum =
  | "PENDING"
  | "AWAITING_ACCEPTANCE"
  | "SUBMITTED"
  | "AWAITING_OPERATOR"
  | "PENDING_INFO"
  | "REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED"

export type ProposalEventType =
  | "PROPOSAL_CREATED"
  | "PARTNER_TERM_ACCEPTED"
  | "ACCEPTANCE_SENT"
  | "CLIENT_ACCEPTED"
  | "CLIENT_DECLINED"
  | "SUBMITTED_TO_PORTAL"
  | "PORTAL_RESPONSE"
  | "OPERATOR_ASSIGNED"
  | "OPERATOR_DECISION"
  | "STATUS_CHANGED"

/**
 * Evento da jornada da proposta (timeline). Espelha
 * `ProposalEvent`/`PROPOSAL_EVENT_TYPES` do backend.
 */
export interface ProposalEvent {
  id: string
  type: ProposalEventType | string
  payload?: Record<string, unknown> | null
  createdAt: string
}

/**
 * Propostas retornam entidades cruas (não DTOs mascarados) com relacionamentos
 * aninhados populados. As chaves que o frontend consume de fato são os campos
 * escalares abaixo; as relações não populadas podem vir como id, objeto ou ficar
 * ausentes — por isso os helpers de leitura em `proposal-status.ts` tratam as
 * variações de serialização.
 */
export interface ProposalClassificationRef {
  id: string
  name?: string
}

export interface ProposalNameRef extends ProposalClassificationRef {}

export interface ProposalClient {
  id: string
  code: string
  name: string
  personType?: string
  documentNumber?: string
  phone?: string | null
  isActive?: boolean
  headquarters?: string | ProposalNameRef | null
  masterAgent?: string | ProposalNameRef | null
  createdAt?: string
}

export interface ProposalProduct {
  id: string
  code: string
  name: string
  supplier?: string | ProposalNameRef | null
  class?: string | ProposalNameRef | null
  subclass?: string | ProposalNameRef | null
  clientTypes?: string[]
  isActive?: boolean
  createdAt?: string
}

export interface ProposalOperator {
  id: string
  code?: string
  fullName?: string
  cpf?: string
  email?: string | null
  region?: string | null
  supplier?: string | ProposalNameRef | null
}

export interface CreditProposal {
  id: string
  /** P48: número curto e único da proposta (sequência do banco). */
  code?: number | null
  client: ProposalClient
  product?: ProposalProduct | null
  supplier?: string | ProposalNameRef | null
  operator?: ProposalOperator | null
  /** Parceiro que indicou o cliente (bot), com o representante dele (F04). */
  partner?: ProposalClient | null
  requestedAmount: string
  preApprovedLimit?: string | null
  downPayment?: string | null
  assetType?: string | null
  licensePlate?: string | null
  /** Quem autoriza pela empresa (PJ) ou o próprio cliente (PF). */
  responsibleName?: string | null
  responsibleCpf?: string | null
  /** F28: AAAA-MM-DD, do sócio ou administrador. */
  responsibleBirthDate?: string | null
  status: ProposalStatusEnum
  externalKey?: string | null
  acceptedAt?: string | null
  /** Presente quando o cliente assinou o aceite na landing (L22). */
  acceptanceSignatureKey?: string | null
  createdAt: string
  updatedAt: string
  events?: ProposalEvent[]
}

export const PROPOSAL_STATUSES: ProposalStatusEnum[] = [
  "PENDING",
  "AWAITING_ACCEPTANCE",
  "SUBMITTED",
  "AWAITING_OPERATOR",
  "PENDING_INFO",
  "REVIEW",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
]

export function isProposalStatus(value: string): value is ProposalStatusEnum {
  return (PROPOSAL_STATUSES as string[]).includes(value)
}

function readableName(value: string | ProposalNameRef | null | undefined): string | null {
  if (typeof value === "string") return value
  if (value && typeof value === "object") return value.name ?? null
  return null
}

export function proposalClientName(proposal: Pick<CreditProposal, "client">): string {
  return proposal.client?.name ?? "—"
}

export function proposalClientDocument(proposal: Pick<CreditProposal, "client">): string | null {
  return proposal.client?.documentNumber ?? null
}

export function proposalProductName(proposal: Pick<CreditProposal, "product">): string {
  return proposal.product?.name ?? "—"
}

export function proposalSupplierName(
  proposal: Pick<CreditProposal, "supplier" | "product">,
): string | null {
  return readableName(proposal.supplier) ?? readableName(proposal.product?.supplier)
}

export function proposalClassName(proposal: Pick<CreditProposal, "product">): string | null {
  return readableName(proposal.product?.class)
}

/** F04: parceiro que fez a indicação. */
export function proposalPartnerName(proposal: Pick<CreditProposal, "partner">): string | null {
  return proposal.partner?.name ?? null
}

/**
 * F04: representante vinculado ao parceiro que indicou. Sem parceiro (proposta
 * criada no painel), o representante do próprio cliente.
 */
export function proposalRepresentativeName(
  proposal: Pick<CreditProposal, "partner" | "client">,
): string | null {
  if (proposal.partner) return readableName(proposal.partner.masterAgent)
  return readableName(proposal.client?.masterAgent)
}

export function proposalOperatorName(proposal: Pick<CreditProposal, "operator">): string | null {
  return proposal.operator?.fullName ?? null
}

/**
 * Código exibido da proposta: o número sequencial (P48), como "#0012". Sem ele
 * (resposta antiga), cai na chave do banco ou no começo do ID.
 */
export function proposalCode(
  proposal: Pick<CreditProposal, "externalKey" | "id"> & { code?: number | null },
  length = 8,
): string {
  if (proposal.code != null) return `#${String(proposal.code).padStart(4, "0")}`
  return `#${(proposal.externalKey ?? proposal.id).replace(/^#/, "").slice(0, length).toUpperCase()}`
}
