"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"
import { BackLink } from "@/components/back-link"
import { Card } from "@/components/Card"
import { ClientForm, type ClientSubmitValues } from "@/components/client-form"
import { Loading } from "@/components/loading"
import { PageHeader } from "@/components/page-header"
import { useClientClassifications, useCreateClient } from "@/features/clients"

export default function NewClientPage() {
  const router = useRouter()
  const createClient = useCreateClient()
  const [error, setError] = useState<string | null>(null)
  // F29: "Novo parceiro" (tela Parceiros) já abre com a classificação 2 · Parceiro.
  const partner = useSearchParams().get("parceiro") === "1"
  const { data: classifications, isLoading: loadingClasses } = useClientClassifications()
  const partnerClassId = classifications?.classes.find((c) => c.code === "2")?.id

  const handleSubmit = async (values: ClientSubmitValues) => {
    setError(null)
    try {
      const client = await createClient.mutateAsync(values)
      router.push(partner ? `/partners/${client.id}` : `/clients/${client.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao criar o cliente.")
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={
          partner ? (
            <BackLink href="/partners" label="Parceiros" />
          ) : (
            <BackLink href="/clients" label="Clientes" />
          )
        }
        title={partner ? "Novo parceiro" : "Novo cliente"}
        description={
          partner
            ? "Escolha o tipo de parceiro e informe o WhatsApp: é por ele que o bot reconhece o parceiro."
            : "Preencha os dados cadastrais para incluir o cliente na carteira."
        }
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <Card.Header>
            <div>
              <Card.Title>{partner ? "Dados do parceiro" : "Dados do cliente"}</Card.Title>
              <Card.Description>Os campos sem “opcional” são obrigatórios.</Card.Description>
            </div>
          </Card.Header>
          <Card.Content>
            {partner && loadingClasses ? (
              <Loading />
            ) : (
              <ClientForm
                initialValues={partner && partnerClassId ? { class_id: partnerClassId } : undefined}
                submitLabel={partner ? "Criar parceiro" : "Criar cliente"}
                submitting={createClient.isPending}
                error={error}
                onSubmit={handleSubmit}
              />
            )}
          </Card.Content>
        </Card>
      </div>
    </div>
  )
}
