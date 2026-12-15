export interface ClientClassificationRef {
  id: string
  code: string
  name: string
}

export interface Client {
  id: string
  code: string
  headquarters: string | null
  masterAgent: string | null
  /** Código e nome da matriz/empresa (P38). */
  headquartersRef: ClientClassificationRef | null
  /** Código e nome do representante/parceiro master (P38). */
  masterAgentRef: ClientClassificationRef | null
  /** Só no detalhe (GET /clients/:id): há clientes ativos ligados a este. */
  hasDependents?: boolean
  class: ClientClassificationRef | null
  subclass: ClientClassificationRef | null
  group: ClientClassificationRef | null
  subgroup: ClientClassificationRef | null
  personType: string
  documentNumber: string
  name: string
  phone: string | null
  email: string | null
  /** F12: data de nascimento (AAAA-MM-DD), pedida pelo bot. */
  birthDate?: string | null
  bankCode: string | null
  agency: string | null
  account: string | null
  accountDigit: string | null
  accountType: string | null
  frontDocumentUrl: string | null
  backDocumentUrl: string | null
  isActive: boolean
  createdAt: string
  /** P22: o que falta no cadastro (vazio = completo), calculado pela API. */
  pendingItems: ClientPendingItem[]
  isComplete: boolean
}

/** P22: pendências do cadastro, na ordem do formulário. Espelha `CLIENT_PENDING_ITEMS` da API. */
export type ClientPendingItem =
  | "phone"
  | "email"
  | "class"
  | "bank_code"
  | "agency"
  | "account"
  | "account_digit"
  | "account_type"
  | "front_document"
  | "back_document"

export const CLIENT_PENDING_LABELS: Record<ClientPendingItem, string> = {
  phone: "Telefone",
  email: "E-mail",
  class: "Classe",
  bank_code: "Banco",
  agency: "Agência",
  account: "Conta",
  account_digit: "Dígito da conta",
  account_type: "Tipo de conta",
  front_document: "Frente do documento",
  back_document: "Verso do documento",
}

/** Onde cada pendência se resolve no detalhe do cliente. */
export const CLIENT_PENDING_TAB: Record<ClientPendingItem, "organization" | "documents"> = {
  phone: "organization",
  email: "organization",
  class: "organization",
  bank_code: "organization",
  agency: "organization",
  account: "organization",
  account_digit: "organization",
  account_type: "organization",
  front_document: "documents",
  back_document: "documents",
}
