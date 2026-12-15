"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/button"
import { Card } from "@/components/Card"
import { ErrorNote } from "@/components/error-note"
import { useClientProductLines, useUpdateClientProductLines } from "@/features/clients"
import { useProductClasses } from "@/features/products"
import { useHasScope } from "@/lib/scopes"

/** Linhas que o bot do WhatsApp já sabe conduzir (as demais ficam salvas para depois). */
const BOT_LINE_CODES = new Set(["1.1", "1.7"])

/**
 * F23: produtos que o parceiro pode indicar. São as linhas de produto
 * (CDC, Refinanciamento…), não o produto de cada banco: o banco é escolhido
 * depois do aceite do cliente.
 */
export function ClientProductLinesCard({ clientId }: { clientId: string }) {
  const canEdit = useHasScope()("clients:update")
  const { data: classes, isLoading: loadingClasses } = useProductClasses()
  const { data: lines, isLoading: loadingLines, error } = useClientProductLines(clientId)
  const update = useUpdateClientProductLines()
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (lines) setSelected(new Set(lines.map((line) => line.id)))
  }, [lines])

  const subclasses = (classes ?? []).flatMap((productClass) => productClass.subclasses)
  const current = new Set((lines ?? []).map((line) => line.id))
  const changed = selected.size !== current.size || [...selected].some((id) => !current.has(id))

  const toggle = (id: string, checked: boolean) => {
    setSaved(false)
    setSelected((previous) => {
      const next = new Set(previous)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }

  const save = () => {
    update.mutate(
      { clientId, productSubclassIds: [...selected] },
      { onSuccess: () => setSaved(true) },
    )
  }

  return (
    <Card className="lg:col-span-3">
      <Card.Header>
        <div>
          <Card.Title>Produtos que pode indicar</Card.Title>
          <Card.Description>
            O bot do WhatsApp mostra ao parceiro só os produtos marcados aqui. Hoje o bot atende CDC
            e Refinanciamento Veículo.
          </Card.Description>
        </div>
      </Card.Header>
      <Card.Content>
        {error ? (
          <ErrorNote className="m-0">Não foi possível carregar os produtos do parceiro.</ErrorNote>
        ) : loadingClasses || loadingLines ? (
          <p className="text-sm text-muted-foreground">Carregando…</p>
        ) : subclasses.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma linha de produto cadastrada.</p>
        ) : (
          <div className="flex flex-col gap-4">
            <fieldset className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" disabled={!canEdit}>
              <legend className="sr-only">Produtos que o parceiro pode indicar</legend>
              {subclasses.map((subclass) => (
                <label
                  key={subclass.id}
                  className="flex cursor-pointer items-start gap-3 text-sm text-text-primary"
                >
                  <input
                    type="checkbox"
                    checked={selected.has(subclass.id)}
                    onChange={(event) => toggle(subclass.id, event.target.checked)}
                    className="mt-0.5 size-[18px] shrink-0 rounded-[4px] border-border-default accent-brand-primary"
                  />
                  <span>
                    {subclass.code} · {subclass.name}
                    {BOT_LINE_CODES.has(subclass.code) ? null : (
                      <span className="block text-xs text-muted-foreground">
                        Ainda não oferecido no WhatsApp
                      </span>
                    )}
                  </span>
                </label>
              ))}
            </fieldset>
            {update.error ? <ErrorNote className="m-0">{update.error.message}</ErrorNote> : null}
            {canEdit ? (
              <div className="flex items-center gap-3">
                <Button disabled={!changed || update.isPending} onClick={save}>
                  {update.isPending ? "Salvando…" : "Salvar produtos"}
                </Button>
                {saved && !changed ? (
                  <span className="text-sm text-muted-foreground" role="status">
                    Produtos salvos.
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
        )}
      </Card.Content>
    </Card>
  )
}
