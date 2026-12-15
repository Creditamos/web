export type ProposalStatusEnum =
  | "PENDING"
  | "AWAITING_ACCEPTANCE"
  | "SUBMITTED"
  | "AWAITING_OPERATOR"
  | "PENDING_INFO"
  | "REVIEW"
  | "APPROVED"
  | "CONTRACT_SENT"
  | "CREDIT_RELEASED"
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
  | "BANK_SENT"
  | "BANK_DECISION"
  | "NO_BANK_AVAILABLE"
  | "NOTICE_SENT"
  | "OPERATOR_TERM_SENT"
  | "OPERATOR_TERM_ACCEPTED"
  | "OPERATOR_TERM_DECLINED"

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

export interface ProposalProductLine {
  id: string
  code?: string
  name?: string
}

/** F21: termo de confidencialidade do operador atual da proposta. */
export interface OperatorTermState {
  status: "PENDING" | "ACCEPTED" | "DECLINED"
  /** Primeiro link enviado ao operador atual. */
  sentAt: string
  decidedAt: string | null
  /** Mais de 24 h sem a confirmação: alerta para o gestor. */
  overdue: boolean
}

export interface CreditProposal {
  id: string
  /** F21: null quando a proposta não tem operador ou foi assumida antes do termo. */
  operatorTerm?: OperatorTermState | null
  /** P48: número curto e único da proposta (sequência do banco). */
  code?: number | null
  client: ProposalClient
  product?: ProposalProduct | null
  /** F17: linha de produto pedida; o banco (produto) sai da ordem da linha. */
  productSubclass?: ProposalProductLine | string | null
  supplier?: string | ProposalNameRef | null
  operator?: ProposalOperator | null
  /** Parceiro que indicou o cliente (bot), com o representante dele (F04). */
  partner?: ProposalClient | null
  requestedAmount: string
  preApprovedLimit?: string | null
  /** F16: valor aprovado pelo banco. */
  approvedAmount?: string | null
  /** F16: documentos pedidos na etapa "Documentos pendentes". */
  pendingDocuments?: string | null
  downPayment?: string | null
  assetType?: string | null
  licensePlate?: string | null
  /** F14: Refinanciamento (só veículo quitado). */
  vehiclePaidOff?: boolean | null
  vehicleOwner?: "CLIENT" | "RELATIVE" | null
  vehicleModel?: string | null
  vehicleYear?: number | null
  /** Valor estimado do veículo (mercado ou FIPE); o pedido é `requestedAmount`. */
  vehicleValue?: string | null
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
  "CONTRACT_SENT",
  "CREDIT_RELEASED",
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

export function proposalProductName(
  proposal: Pick<CreditProposal, "product" | "productSubclass">,
): string {
  return proposal.product?.name ?? proposalLineName(proposal) ?? "—"
}

/** F17: linha de produto da proposta (CDC, Refinanciamento…). */
export function proposalLineName(proposal: Pick<CreditProposal, "productSubclass">): string | null {
  const line = proposal.productSubclass
  return line && typeof line === "object" ? (line.name ?? null) : null
}

export function proposalLineId(proposal: Pick<CreditProposal, "productSubclass">): string | null {
  const line = proposal.productSubclass
  if (typeof line === "string") return line
  return line?.id ?? null
}

/** F17: status em que a proposta está com (ou esperando) um banco. */
export const BANK_ACTION_STATUSES: ProposalStatusEnum[] = [
  "AWAITING_OPERATOR",
  "PENDING_INFO",
  "REVIEW",
]

/** F17: motivos da recusa do banco. */
export const BANK_REJECTION_REASONS = {
  SCORE: "Score",
  INCOME: "Renda",
  DOCUMENTS: "Documentação",
  BANK_POLICY: "Política do banco",
  OTHER: "Outro",
} as const
export type BankRejectionReason = keyof typeof BANK_REJECTION_REASONS

export type BankAttemptDecision =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "NO_RESPONSE"
  | "REPLACED"
  | "CLOSED"

export const BANK_ATTEMPT_LABELS: Record<BankAttemptDecision, string> = {
  PENDING: "Com o banco",
  APPROVED: "Aprovou",
  REJECTED: "Recusou",
  NO_RESPONSE: "Sem resposta",
  REPLACED: "Trocado pelo gestor",
  CLOSED: "Encerrada",
}

/** F17: um banco por onde a proposta passou. */
export interface BankAttempt {
  id: string
  supplierId: string
  supplierName: string
  productId: string
  productName: string
  operatorId: string | null
  operatorName: string | null
  sentAt: string
  decidedAt: string | null
  decision: BankAttemptDecision
  reason: BankRejectionReason | null
  reasonLabel: string | null
  note: string | null
  manual: boolean
  actor: string | null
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

/** F09: mensagem da conversa da indicação (bot) ou aviso de etapa (F16). */
export interface ConversationMessage {
  id: string
  at: string
  direction: "IN" | "OUT"
  phone: string
  text: string
  kind: "bot" | "notice"
  to?: "partner" | "client"
}

/** F10: um aceite guardado como prova. */
export interface EvidenceAcceptance {
  name: string
  document: string | null
  phone: string | null
  acceptedAt: string | null
  ip: string | null
  userAgent: string | null
  signatureSource: "new" | "saved" | null
  hasSignature: boolean
  termVersion: string | null
  term: { kind: string; title: string; text: string } | null
}

export interface ProposalEvidence {
  partner: (EvidenceAcceptance & { linkSentAt: string | null }) | null
  client: (EvidenceAcceptance & { linkSentAt: string | null; signerName: string | null }) | null
  /** F21: termos dos operadores que receberam os dados, em ordem. */
  operators: (EvidenceAcceptance & { id: string; linkSentAt: string | null })[]
  conversation: ConversationMessage[]
}

/** F14: idade do veículo pelo ano de fabricação ("7 anos"). */
export function vehicleAgeLabel(year: number, now: Date = new Date()): string {
  const age = Math.max(0, now.getFullYear() - year)
  if (age === 0) return "do ano"
  return age === 1 ? "1 ano" : `${age} anos`
}

/** F14: valor pedido sobre o valor do veículo ("R$ 40.000,00 de R$ 50.000,00, 80%"). */
export function vehicleShare(requested: string | number, vehicleValue: string | number): number {
  const value = Number(vehicleValue)
  return value > 0 ? Math.round((Number(requested) / value) * 100) : 0
}
