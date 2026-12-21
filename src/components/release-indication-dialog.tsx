"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/button"
import { Dialog } from "@/components/Dialog"
import { type BlockedIndication, useReleaseIndication } from "@/features/partners"
import { maskDocument } from "@/lib/format"

interface ReleaseIndicationDialogProps {
  partnerId: string
  partnerName: string
  /** Null fecha o modal. */
  item: BlockedIndication | null
  onClose: () => void
  onReleased: (notified: boolean) => void
}

/** F55: libera o parceiro para uma indicação e, se marcado, passa o cliente para a rede dele. */
export function ReleaseIndicationDialog({
  partnerId,
  partnerName,
  item,
  onClose,
  onReleased,
}: ReleaseIndicationDialogProps) {
  const release = useReleaseIndication(partnerId)
  const [transfer, setTransfer] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const document = item?.document

  useEffect(() => {
    if (!document) return
    setTransfer(false)
    setError(null)
  }, [document])

  const client = item?.client
  const submit = async () => {
    if (!item) return
    setError(null)
    try {
      const { notified } = await release.mutateAsync({ document: item.document, transfer })
      onReleased(notified)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível liberar.")
    }
  }

  return (
    <Dialog open={item !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <Dialog.Content showCloseButton className="max-w-md">
        <Dialog.Header>
          <Dialog.Title>Liberar indicação</Dialog.Title>
          <Dialog.Description>
            {partnerName} poderá indicar este cliente uma vez. O bot mantém os dados do cadastro.
          </Dialog.Description>
        </Dialog.Header>
        <Dialog.Body className="flex flex-col gap-4">
          {item && client ? (
            <div className="text-sm">
              <p className="font-medium text-text-primary">{client.name}</p>
              <p className="text-text-secondary">{maskDocument(item.document)}</p>
              <p className="text-text-secondary">
                Hoje na rede de: {client.agentName ?? "ninguém"}
              </p>
            </div>
          ) : null}
          {client?.isPartner ? (
            <p className="text-sm text-text-secondary">
              Este cadastro também é de um parceiro. Para mudar a rede dele, troque o representante
              no cadastro.
            </p>
          ) : client && client.agentName !== partnerName ? (
            <label className="flex cursor-pointer items-start gap-2.5 text-sm text-text-primary">
              <input
                type="checkbox"
                className="mt-0.5 size-4 accent-brand-primary"
                checked={transfer}
                onChange={(event) => setTransfer(event.target.checked)}
              />
              <span>
                Transferir o cliente para {partnerName}
                <span className="block text-xs text-text-secondary">
                  As propostas anteriores continuam com quem indicou.
                </span>
              </span>
            </label>
          ) : null}
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
        </Dialog.Body>
        <Dialog.Footer>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="button" disabled={release.isPending} onClick={() => void submit()}>
            {release.isPending ? "Aguarde..." : "Liberar indicação"}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  )
}
