export type ProductClientType = "INDIVIDUAL" | "CORPORATE"

export interface CreditProduct {
  id: string
  supplier: string | null
  supplierId?: string | null
  code: string
  name: string
  class: string | null
  classId?: string | null
  subclass: string | null
  subclassId?: string | null
  clientTypes: ProductClientType[]
  isActive: boolean
  /** F17: posição do banco na ordem da linha (1 = primeiro). */
  linePriority?: number | null
  createdAt: string
}

/** F17: bancos de uma linha de produto, na ordem de preferência. */
export interface ProductLineOrder {
  subclassId: string
  code: string
  name: string
  className: string | null
  products: {
    id: string
    code: string
    name: string
    supplier: string
    supplierId: string
    supplierActive: boolean
    clientTypes: ProductClientType[]
    isActive: boolean
    linePriority: number | null
  }[]
}

export interface ProductSubclass {
  id: string
  code: string
  name: string
}

export interface ProductClass {
  id: string
  code: string
  name: string
  subclasses: ProductSubclass[]
}

export interface CreateProductInput {
  code: string
  name: string
  supplier_id: string
  class_id: string
  subclass_id?: string | null
  client_types?: ProductClientType[]
}

export interface UpdateProductInput {
  code?: string
  name?: string
  supplier_id?: string
  class_id?: string
  subclass_id?: string | null
  client_types?: ProductClientType[]
  is_active?: boolean
}
