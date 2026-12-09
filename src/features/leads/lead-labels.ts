import type { StatusTone } from "@/features/proposals/proposal-status"
import type { LeadKind, LeadStatus } from "./interfaces"

/** Formulário da landing que gerou o contato. */
export const LEAD_KIND_LABELS: Record<LeadKind, string> = {
  CONTACT: "Contato",
  PARTNER: "Parceiro de indicação",
  DEALER: "Concessionária / lojista",
  FLEET: "Transportadora / frotista",
  ASSOCIATION: "Associação / cooperativa",
  FINANCING: "Pedido de financiamento",
}
export const LEAD_KINDS = Object.keys(LEAD_KIND_LABELS) as LeadKind[]

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: "Novo",
  IN_PROGRESS: "Em atendimento",
  DONE: "Concluído",
  DISCARDED: "Descartado",
}
export const LEAD_STATUSES = Object.keys(LEAD_STATUS_LABELS) as LeadStatus[]

// Mesma regra de cor das propostas: laranja = a equipe precisa agir.
export const LEAD_STATUS_TONES: Record<LeadStatus, StatusTone> = {
  NEW: "pending",
  IN_PROGRESS: "info",
  DONE: "success",
  DISCARDED: "muted",
}

export const PERSON_TYPE_LABELS = {
  INDIVIDUAL: "Pessoa Física",
  CORPORATE: "Pessoa Jurídica",
} as const
