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
  bankCode: string | null
  agency: string | null
  account: string | null
  accountDigit: string | null
  accountType: string | null
  frontDocumentUrl: string | null
  backDocumentUrl: string | null
  isActive: boolean
  createdAt: string
}
