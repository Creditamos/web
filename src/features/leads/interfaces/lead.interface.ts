export type LeadKind = "CONTACT" | "PARTNER" | "DEALER" | "FLEET" | "ASSOCIATION" | "FINANCING"
export type LeadStatus = "NEW" | "IN_PROGRESS" | "DONE" | "DISCARDED"

export interface LeadField {
  name: string
  label: string
  value: string
}

export interface LeadDocument {
  field: string
  label: string
  fileName: string
  url: string
  mimeType: string
  size: number
}

export interface LeadClientRef {
  id: string
  code: string
  name: string
}

/** Cliente que já tem o mesmo CPF/CNPJ ou telefone do contato. */
export interface LeadDuplicate extends LeadClientRef {
  isPartner: boolean
  match: "document" | "phone"
}

/** F60: Link 2 de um contato aprovado sem CPF/CNPJ (Link 1). */
export interface LeadRegistration {
  /** Link ainda aberto; `null` depois de completo. */
  url: string | null
  sentAt: string | null
  completedAt: string | null
  approvedBy: string | null
  approvedAt: string
}

/** Contato ou cadastro enviado por um formulário da landing. */
export interface Lead {
  id: string
  kind: LeadKind
  status: LeadStatus
  personType: "INDIVIDUAL" | "CORPORATE" | null
  name: string
  email: string | null
  phone: string
  documentNumber: string | null
  message: string | null
  fields: LeadField[]
  documents: LeadDocument[]
  sourcePage: string | null
  notes: string | null
  /** F30/F31: veio por um link de convite. */
  invited: boolean
  /** Parceiro que convidou; `null` no convite da Creditamos e no site. */
  inviter: LeadClientRef | null
  /** Parceiro criado na aprovação. */
  client: LeadClientRef | null
  /** F60: aprovado pelo Link 1, aguardando ou com o Link 2 completo. */
  registration: LeadRegistration | null
  createdAt: string
  updatedAt: string
}

/** Contato aberto no painel, com os avisos de duplicado. */
export interface LeadDetail extends Lead {
  duplicates: LeadDuplicate[]
}
