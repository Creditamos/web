export interface OperatorSupplierRef {
  id: string
  code: string
  name: string
}

export interface OperatorProductRef {
  id: string
  code: string
  name: string
}

export interface Operator {
  id: string
  supplier: OperatorSupplierRef | null
  code: string
  fullName: string
  cpf: string
  rg: string | null
  birthDate: string | null
  phone: string | null
  email: string | null
  isActive: boolean
  /** D01: recebe as propostas dos DDDs que nenhum operador do banco atende. */
  isDefault: boolean
  /** F05: produtos do banco que o operador atende. */
  products: OperatorProductRef[]
  /** F06: DDDs que o operador atende. */
  areaCodes: string[]
  createdAt: string
}

/** F06: o que falta de operador em cada banco. */
export interface SupplierCoverage {
  supplier: { id: string; code: string; name: string }
  defaultOperator: { id: string; fullName: string } | null
  products: Array<{
    id: string
    code: string
    name: string
    operatorCount: number
    uncoveredAreaCodes: string[]
  }>
}
