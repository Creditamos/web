"use client"

import { useState } from "react"
import { Button } from "@/components/button"
import { Dialog } from "@/components/Dialog"

interface ConfirmDialogProps {
  open: boolean
  title: string
  description?: string
  confirmLabel?: string
  loading?: boolean
  destructive?: boolean
  onConfirm: () => unknown
  onOpenChange: (open: boolean) => void
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirmar",
  loading = false,
  destructive = false,
  onConfirm,
  onOpenChange,
}: ConfirmDialogProps) {
  const [pending, setPending] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  // P50: se a ação falhar, a mensagem aparece no próprio modal (antes virava
  // erro não tratado na página e o modal fechava sem explicar nada).
  const handleConfirm = async () => {
    setPending(true)
    setError(null)
    try {
      await onConfirm()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível concluir a ação.")
    } finally {
      setPending(false)
    }
  }

  const handleOpenChange = (next: boolean) => {
    if (!next) setError(null)
    onOpenChange(next)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <Dialog.Content showCloseButton className="max-w-md">
        <Dialog.Header>
          <Dialog.Title>{title}</Dialog.Title>
          {description ? <Dialog.Description>{description}</Dialog.Description> : null}
        </Dialog.Header>
        {error ? (
          <p
            role="alert"
            className="mx-7 mt-5 rounded-[10px] bg-status-rejected-bg px-3 py-2.5 text-sm text-status-rejected-fg"
          >
            {error}
          </p>
        ) : null}
        <Dialog.Footer className="mt-2">
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            type="button"
            variant={destructive ? "destructive" : "default"}
            disabled={loading || pending}
            onClick={() => void handleConfirm()}
          >
            {pending ? "Aguarde..." : confirmLabel}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  )
}

export function useConfirmDialog(defaultOpen = false) {
  const [open, setOpen] = useState(defaultOpen)
  return { open, setOpen }
}
