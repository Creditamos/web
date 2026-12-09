"use client"

import { useState } from "react"

import { Button } from "@/components/button"
import { ClassificationManager } from "@/components/classification-manager"
import { PageHeader } from "@/components/page-header"
import { PageTabs } from "@/components/page-tabs"
import { TablePanel } from "@/components/table-panel"
import { useUrlFilter } from "@/hooks/use-url-filter.hook"
import { Can } from "@/lib/scopes"

type Tab = "class" | "group"

/** Figma T13/T14: Classificações com abas Classes e Grupos. */
export default function ClassificationsPage() {
  // Aba na URL (?aba=grupos): recarregar ou compartilhar o link mantém a aba (P28).
  const [aba, setAba] = useUrlFilter("aba", "classes")
  const tab: Tab = aba === "grupos" ? "group" : "class"
  const [creating, setCreating] = useState(false)

  return (
    <Can
      scope="clients:read"
      fallback={
        <PageHeader
          title="Classificações"
          description="Você não tem permissão para visualizar as classificações de clientes."
        />
      }
    >
      <div className="flex flex-col gap-5">
        <PageHeader
          title="Classificações"
          description="Classes e grupos usados para segmentar os clientes na carteira."
          actions={
            <Can scope="clients:update">
              <Button onClick={() => setCreating(true)}>
                {tab === "class" ? "+ Nova classe" : "+ Novo grupo"}
              </Button>
            </Can>
          }
        />
        <PageTabs
          aria-label="Tipo de classificação"
          items={[
            { label: "Classes", value: "class" },
            { label: "Grupos", value: "group" },
          ]}
          value={tab}
          onValueChange={(value) => {
            setAba(value === "group" ? "grupos" : "classes")
            setCreating(false)
          }}
        />
        <TablePanel className="pt-5 pb-6">
          <ClassificationManager tab={tab} creating={creating} onCreatingChange={setCreating} />
        </TablePanel>
      </div>
    </Can>
  )
}
