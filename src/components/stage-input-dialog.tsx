"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/button"
import { Dialog } from "@/components/Dialog"
import { Input } from "@/components/input"
import { Label } from "@/components/label"

function maskCurrencyInput(value: string): string {
  const cents = Number(value.replace(/\D/g, "") || "0")
  if (!cents) return ""
  return `R$ ${(cents / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function parseCurrency(value: string): number {
  return Number(value.replace(/\D/g, "") || "0") / 100
}

type StageInputDialogProps = {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  onOpenChange: (open: boolean) => void
} & (
  | {
      /** F16: valor aprovado (etapa "Aprovada"). */
      kind: "amount"
      defaultAmount?: number
      onConfirm: (amount: number) => Promise<unknown>
    }
  | {
      /** F16: documentos pendentes. */
      kind: "documents"
      onConfirm: (documents: string) => Promise<unknown>
    }
)

/** F16: confirma uma etapa que pede um dado (valor aprovado ou documentos). */
export function StageInputDialog(props: StageInputDialogProps) {
  const { open, title, description, confirmLabel, onOpenChange } = props
  const [value, setValue] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const defaultAmount = props.kind === "amount" ? props.defaultAmount : undefined

  useEffect(() => {
    if (!open) return
    setError(null)
    setValue(defaultAmount ? maskCurrencyInput(defaultAmount.toFixed(2)) : "")
  }, [open, defaultAmount])

  const submit = async () => {
    setError(null)
    setSaving(true)
    try {
      if (props.kind === "amount") {
        const amount = parseCurrency(value)
        if (amount <= 0) {
          setError("Informe o valor aprovado.")
          return
        }
        await props.onConfirm(amount)
      } else {
        const documents = value.trim()
        if (documents.length < 3) {
          setError("Informe os documentos pendentes.")
          return
        }
        await props.onConfirm(documents)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível registrar a etapa.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Content showCloseButton className="max-w-md">
        <Dialog.Header>
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Description>{description}</Dialog.Description>
        </Dialog.Header>
        <Dialog.Body className="flex flex-col gap-1.5">
          {props.kind === "amount" ? (
            <>
              <Label htmlFor="stage-approved-amount">Valor aprovado</Label>
              <Input
                id="stage-approved-amount"
                value={value}
                onChange={(event) => setValue(maskCurrencyInput(event.target.value))}
                placeholder="R$ 0,00"
                inputMode="numeric"
              />
            </>
          ) : (
            <>
              <Label htmlFor="stage-documents">Documentos pendentes</Label>
              <textarea
                id="stage-documents"
                value={value}
                maxLength={1000}
                rows={3}
                placeholder="Ex.: comprovante de renda, CNH"
                onChange={(event) => setValue(event.target.value)}
                className="w-full rounded-md border border-input bg-transparent px-2.5 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15"
              />
              <p className="text-xs text-muted-foreground">
                O parceiro e o cliente recebem esta lista no WhatsApp.
              </p>
            </>
          )}
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
        </Dialog.Body>
        <Dialog.Footer>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="button" disabled={saving} onClick={() => void submit()}>
            {saving ? "Aguarde..." : confirmLabel}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  )
}
