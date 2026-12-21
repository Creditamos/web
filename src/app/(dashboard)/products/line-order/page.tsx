"use client"

import { ArrowDownIcon, ArrowUpIcon } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/button"
import { Card } from "@/components/Card"
import { EmptyState } from "@/components/empty-state"
import { ErrorNote } from "@/components/error-note"
import { Loading } from "@/components/loading"
import { PageHeader } from "@/components/page-header"
import { SectionTabs } from "@/components/section-tabs"
import { Tag } from "@/components/tag"
import { type ProductLineOrder, useLineOrder, useUpdateLineOrder } from "@/features/products"
import { useHasScope } from "@/lib/scopes"

type LineProduct = ProductLineOrder["products"][number]

function audienceLabel(product: LineProduct): string {
  const pj = product.clientTypes.includes("CORPORATE")
  const pf = product.clientTypes.includes("INDIVIDUAL")
  return pj && pf ? "PJ e PF" : pj ? "PJ" : "PF"
}

/**
 * F17: ordem de preferência dos bancos em cada linha de produto. A proposta
 * aceita vai ao primeiro banco; se ele recusa, segue para o próximo.
 */
export default function LineOrderPage() {
  const { data: lines, isLoading, error } = useLineOrder()

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Bancos / Produtos"
        description="Qual banco recebe a proposta primeiro em cada linha de produto. Se ele recusar, ela segue para o próximo."
      />
      <SectionTabs section="products-partners" />

      {isLoading ? (
        <Loading />
      ) : error ? (
        <ErrorNote>Não foi possível carregar a ordem dos bancos. {error.message}</ErrorNote>
      ) : (lines ?? []).length === 0 ? (
        <EmptyState
          title="Nenhuma linha de produto"
          description="Não há linhas de produto ativas."
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {(lines ?? []).map((line) => (
            <LineCard key={line.subclassId} line={line} />
          ))}
        </div>
      )}
    </div>
  )
}

function LineCard({ line }: { line: ProductLineOrder }) {
  const canEdit = useHasScope()("products:update")
  const update = useUpdateLineOrder()
  const [error, setError] = useState<string | null>(null)

  const move = async (index: number, delta: -1 | 1) => {
    const ids = line.products.map((product) => product.id)
    const target = index + delta
    if (target < 0 || target >= ids.length) return
    ;[ids[index], ids[target]] = [ids[target], ids[index]]
    setError(null)
    try {
      await update.mutateAsync({ subclassId: line.subclassId, productIds: ids })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível salvar a ordem.")
    }
  }

  return (
    <Card>
      <Card.Header>
        <div>
          <Card.Title>
            {line.code} · {line.name}
          </Card.Title>
          {line.className ? <Card.Description>{line.className}</Card.Description> : null}
        </div>
      </Card.Header>
      <Card.Content className="flex flex-col gap-3">
        {line.products.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhum produto nesta linha. Propostas desta linha ficam sem banco.
          </p>
        ) : (
          <ol
            aria-label={`Ordem dos bancos em ${line.name}`}
            className="flex flex-col divide-y divide-border rounded-lg border border-border"
          >
            {line.products.map((product, index) => {
              const off = !product.isActive || !product.supplierActive
              return (
                <li key={product.id} className="flex items-center gap-3 px-3 py-2.5">
                  <span className="w-6 shrink-0 text-center text-sm font-semibold text-text-secondary">
                    {index + 1}º
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={
                        off
                          ? "truncate text-sm text-text-secondary line-through"
                          : "truncate text-sm font-medium text-text-primary"
                      }
                    >
                      {product.supplier}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {product.name} ({product.code})
                    </p>
                  </div>
                  <span className="flex shrink-0 items-center gap-1.5">
                    {off ? <Tag tone="alert">Inativo</Tag> : null}
                    <Tag>{audienceLabel(product)}</Tag>
                  </span>
                  {canEdit ? (
                    <span className="flex shrink-0 gap-1">
                      <Button
                        variant="outline"
                        size="icon-sm"
                        aria-label={`Subir ${product.supplier}`}
                        disabled={index === 0 || update.isPending}
                        onClick={() => void move(index, -1)}
                      >
                        <ArrowUpIcon />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon-sm"
                        aria-label={`Descer ${product.supplier}`}
                        disabled={index === line.products.length - 1 || update.isPending}
                        onClick={() => void move(index, 1)}
                      >
                        <ArrowDownIcon />
                      </Button>
                    </span>
                  ) : null}
                </li>
              )
            })}
          </ol>
        )}
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </Card.Content>
    </Card>
  )
}
