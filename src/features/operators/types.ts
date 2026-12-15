export interface OperatorSubmitValues {
  supplier_id: string
  code: string
  full_name: string
  cpf: string
  phone?: string
  email?: string
  rg?: string
  birth_date?: string
  product_ids?: string[]
  area_codes?: string[]
  is_default?: boolean
}
