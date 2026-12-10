"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { BackLink } from "@/components/back-link"
import { Card } from "@/components/Card"
import { PageHeader } from "@/components/page-header"
import { RoleForm, type RoleSubmitValues } from "@/components/role-form"
import { useCreateRole } from "@/features/roles"

export default function NewRolePage() {
  const router = useRouter()
  const createRole = useCreateRole()
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (values: RoleSubmitValues) => {
    setError(null)
    try {
      const role = await createRole.mutateAsync(values)
      router.push(`/roles/${role.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao criar o perfil.")
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={<BackLink href="/roles" label="Perfis & Acessos" />}
        title="Novo perfil"
        description="Defina o que este perfil pode ver e fazer no painel."
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <Card.Header>
            <div>
              <Card.Title>Dados do perfil</Card.Title>
              <Card.Description>Dê um nome ao perfil e marque as permissões.</Card.Description>
            </div>
          </Card.Header>
          <Card.Content>
            <RoleForm
              submitLabel="Criar perfil"
              submitting={createRole.isPending}
              error={error}
              onSubmit={handleSubmit}
            />
          </Card.Content>
        </Card>
      </div>
    </div>
  )
}
