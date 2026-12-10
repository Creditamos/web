"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { BackLink } from "@/components/back-link"
import { Card } from "@/components/Card"
import { PageHeader } from "@/components/page-header"
import { ProductForm } from "@/components/product-form"
import { type CreateProductInput, useCreateProduct } from "@/features/products"

export default function NewProductPage() {
  const router = useRouter()
  const createProduct = useCreateProduct()
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (values: CreateProductInput) => {
    setError(null)
    try {
      const product = await createProduct.mutateAsync(values)
      router.push(`/products/${product.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao criar o produto.")
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={<BackLink href="/products" label="Produtos" />}
        title="Novo produto"
        description="Cadastre um produto de crédito associado a um fornecedor/banco parceiro."
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <Card.Header>
            <div>
              <Card.Title>Dados do produto</Card.Title>
              <Card.Description>Os campos sem “opcional” são obrigatórios.</Card.Description>
            </div>
          </Card.Header>
          <Card.Content>
            <ProductForm
              submitLabel="Criar produto"
              submitting={createProduct.isPending}
              error={error}
              onSubmit={handleSubmit}
            />
          </Card.Content>
        </Card>
      </div>
    </div>
  )
}
