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
  createdAt: string
  updatedAt: string
}
