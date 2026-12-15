import type { Scope } from "@/lib/scopes"
import type { ProposalStatusEnum } from "./interfaces/credit-proposal.interface"

export type StatusTone = "success" | "warning" | "pending" | "danger" | "info" | "muted"

export const PROPOSAL_STATUS_LABELS: Record<ProposalStatusEnum, string> = {
  // P56: proposta recém-criada; "Pendente" se confundia com "Aguardando informações".
  PENDING: "Nova",
  AWAITING_ACCEPTANCE: "Aguardando aceite",
  SUBMITTED: "Enviada ao banco",
  AWAITING_OPERATOR: "Aguardando operador",
  // F16: a etapa em que o operador pede documentos.
  PENDING_INFO: "Documentos pendentes",
  REVIEW: "Em análise",
  APPROVED: "Aprovada",
  CONTRACT_SENT: "Contrato enviado",
  CREDIT_RELEASED: "Crédito liberado",
  REJECTED: "Recusada",
  CANCELLED: "Cancelada",
}

/**
 * Cor de cada status (P05). O Figma define 5 cores; os outros status seguem a mesma regra,
 * "de quem é a vez", para a cor dizer o que fazer sem ler o texto:
 * - laranja (pending): a equipe precisa agir — Pendente, Aguardando informações;
 * - amarelo (warning): espera o cliente — Aguardando aceite;
 * - azul (info): em andamento, fora das mãos da equipe — Em análise, Enviada ao banco,
 *   Aguardando operador (pré-aprovada, espera a decisão do operador do banco);
 * - verde, vermelho e cinza: finais — Aprovada, Recusada, Cancelada.
 * O texto do selo continua distinguindo status da mesma cor.
 */
export const PROPOSAL_STATUS_TONES: Record<ProposalStatusEnum, StatusTone> = {
  PENDING: "pending",
  AWAITING_ACCEPTANCE: "warning",
  SUBMITTED: "info",
  AWAITING_OPERATOR: "info",
  PENDING_INFO: "pending",
  REVIEW: "info",
  APPROVED: "success",
  CONTRACT_SENT: "success",
  CREDIT_RELEASED: "success",
  REJECTED: "danger",
  CANCELLED: "muted",
}

/**
 * Máquina de estados espelhada no value object `ProposalStatus` do backend
 * (src/value-objects/proposal-status.vo.ts). Transições para fora desta tabela
 * são rejeitadas pelo backend com 409.
 */
export const PROPOSAL_TRANSITIONS: Record<ProposalStatusEnum, ProposalStatusEnum[]> = {
  PENDING: ["REVIEW", "APPROVED", "REJECTED", "CANCELLED", "AWAITING_ACCEPTANCE"],
  AWAITING_ACCEPTANCE: ["SUBMITTED", "REJECTED", "CANCELLED"],
  SUBMITTED: ["AWAITING_OPERATOR", "PENDING_INFO", "REJECTED", "CANCELLED"],
  // F16: aguardando operador → em análise ↔ documentos pendentes → aprovada →
  // contrato enviado → crédito liberado. A troca de banco fica na seção Bancos (F17).
  AWAITING_OPERATOR: ["REVIEW", "PENDING_INFO", "APPROVED", "REJECTED", "CANCELLED"],
  REVIEW: ["PENDING_INFO", "APPROVED", "REJECTED", "CANCELLED"],
  PENDING_INFO: ["REVIEW", "APPROVED", "REJECTED", "CANCELLED"],
  APPROVED: ["CONTRACT_SENT", "CANCELLED"],
  CONTRACT_SENT: ["CREDIT_RELEASED", "CANCELLED"],
  CREDIT_RELEASED: [],
  REJECTED: [],
  CANCELLED: [],
}

export const PROPOSAL_TRANSITION_LABELS: Partial<Record<ProposalStatusEnum, string>> = {
  REVIEW: "Em análise",
  AWAITING_ACCEPTANCE: "Registrar aceite",
  SUBMITTED: "Enviar ao banco",
  AWAITING_OPERATOR: "Enviar ao operador",
  PENDING_INFO: "Documentos pendentes",
  APPROVED: "Aprovar",
  CONTRACT_SENT: "Contrato enviado",
  CREDIT_RELEASED: "Crédito liberado",
  REJECTED: "Recusar",
  CANCELLED: "Cancelar",
}

export function proposalTransitions(status: ProposalStatusEnum): ProposalStatusEnum[] {
  return PROPOSAL_TRANSITIONS[status] ?? []
}

export function proposalTransitionScope(next: ProposalStatusEnum): Scope {
  switch (next) {
    case "APPROVED":
      return "proposals:approve"
    case "REJECTED":
      return "proposals:reject"
    default:
      return "proposals:update"
  }
}

/** F24: no Seguro Saúde, "Aprovada" é "Cotação enviada" e "Crédito liberado" é "Plano ativo". */
const HEALTH_STATUS_LABELS: Partial<Record<ProposalStatusEnum, string>> = {
  APPROVED: "Cotação enviada",
  CREDIT_RELEASED: "Plano ativo",
}

/** Rótulo do status conforme o produto da proposta. */
export function proposalStatusLabel(status: ProposalStatusEnum, health = false): string {
  return (health ? HEALTH_STATUS_LABELS[status] : undefined) ?? PROPOSAL_STATUS_LABELS[status]
}

/** Rótulo do botão da etapa conforme o produto da proposta. */
export function proposalTransitionLabel(next: ProposalStatusEnum, health = false): string {
  return (
    (health ? HEALTH_STATUS_LABELS[next] : undefined) ?? PROPOSAL_TRANSITION_LABELS[next] ?? next
  )
}
