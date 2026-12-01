export type CreateProposalInput = {
  client_document: string
  product_id: string
  operator_id?: string
  requested_amount: number
  accepted_term: boolean
  responsible_name?: string
  responsible_phone?: string
  /** Cadastra o cliente junto com a proposta (mesma transação na API). */
  new_client?: {
    name: string
    phone: string
    headquarters_id?: string
    class_id?: string
    subclass_id?: string
  }
}
