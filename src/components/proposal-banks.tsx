"use client"

import { useState } from "react"
import { Alert } from "@/components/alert"
import { Button } from "@/components/button"
import { Card } from "@/components/Card"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { Dialog } from "@/components/Dialog"
import { Label } from "@/components/label"
import { NativeSelect } from "@/components/select-native"
import { StageInputDialog } from "@/components/stage-input-dialog"
import { Tag } from "@/components/tag"
import { useLineOrder } from "@/features/products"
import {
  BANK_ACTION_STATUSES,
  BANK_ATTEMPT_LABELS,
  BANK_REJECTION_REASONS,
  type BankAction,
  type BankAttempt,
  type BankOutcome,
  type BankRejectionReason,
  type CreditProposal,
  proposalLineId,
  proposalLineName,
  useBankAction,
  useBankAttempts,
} from "@/features/proposals"
import { formatDateTime } from "@/lib/format"
import { Can } from "@/lib/scopes"

const OUTCOME_MESSAGES: Record<BankOutcome, string> = {
  sent: "A proposta foi enviada ao banco.",
  "no-bank": "Nenhum banco da ordem atende esta proposta. Escolha um banco.",
  approved: "Proposta aprovada.",
  rejected: "Era o último banco da ordem: a proposta foi recusada.",
}

const ATTEMPT_TONES: Record<BankAttempt["decision"], string> = {
  PENDING: "bg-status-awaiting-bg text-status-awaiting-fg",
  APPROVED: "bg-status-approved-bg text-status-approved-fg",
  REJECTED: "bg-status-rejected-bg text-status-rejected-fg",
  NO_RESPONSE: "bg-bg-subtle text-text-strong",
  REPLACED: "bg-bg-subtle text-text-strong",
  CLOSED: "bg-bg-subtle text-text-strong",
}

/**
 * F17: bancos por onde a proposta passou, na ordem, e as ações do gestor:
 * registrar a resposta do banco, enviar ao próximo da ordem ou escolher outro.
 */
export function ProposalBanks({ proposal }: { proposal: CreditProposal }) {
  const { data: attempts, isLoading } = useBankAttempts(proposal.id)
  const action = useBankAction(proposal.id)
  const [notice, setNotice] = useState<string | null>(null)
  const [dialog, setDialog] = useState<"approve" | "reject" | "next" | "choose" | null>(null)

  const active = BANK_ACTION_STATUSES.includes(proposal.status)
  const pending = attempts?.find((attempt) => attempt.decision === "PENDING") ?? null
  const lineName = proposalLineName(proposal)

  const run = async (next: BankAction) => {
    const outcome = await action.mutateAsync(next)
    setNotice(OUTCOME_MESSAGES[outcome])
    setDialog(null)
  }

  if (!active && !isLoading && (attempts ?? []).length === 0) return null

  return (
    <Card>
      <Card.Header>
        <div>
          <Card.Title>Bancos</Card.Title>
          <Card.Description>
            {lineName
              ? `A proposta passa pelos bancos de ${lineName} na ordem de preferência; se um recusa, segue para o próximo.`
              : "A proposta passa pelos bancos da linha na ordem de preferência; se um recusa, segue para o próximo."}
          </Card.Description>
        </div>
      </Card.Header>
      <Card.Content className="flex flex-col gap-4">
        {active && !pending && !isLoading ? (
          <Alert tone="warning" title="Proposta sem banco">
            Nenhum banco da ordem atende esta proposta (produto, tipo de cliente ou operador). Use
            “Escolher banco” para enviar a um banco.
          </Alert>
        ) : null}

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Carregando bancos...</p>
        ) : (attempts ?? []).length > 0 ? (
          <ol className="flex flex-col divide-y divide-border rounded-lg border border-border">
            {(attempts ?? []).map((attempt, index) => (
              <li
                key={attempt.id}
                className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-text-primary">
                    {index + 1}. {attempt.supplierName}
                    <span className="font-normal text-text-secondary">
                      {" "}
                      · {attempt.productName}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Enviada em {formatDateTime(attempt.sentAt)}
                    {attempt.operatorName
                      ? ` · Operador: ${attempt.operatorName}`
                      : " · Sem operador"}
                    {attempt.decidedAt
                      ? ` · Respondida em ${formatDateTime(attempt.decidedAt)}`
                      : ""}
                  </p>
                  {attempt.reasonLabel ? (
                    <p className="text-xs text-text-secondary">
                      Motivo: {attempt.reasonLabel}
                      {attempt.note ? ` · ${attempt.note}` : ""}
                    </p>
                  ) : null}
                </div>
                <span className="flex shrink-0 flex-wrap items-center gap-1.5">
                  {attempt.manual ? <Tag>Escolhido no painel</Tag> : null}
                  <Tag className={ATTEMPT_TONES[attempt.decision]}>
                    {BANK_ATTEMPT_LABELS[attempt.decision]}
                  </Tag>
                </span>
              </li>
            ))}
          </ol>
        ) : null}

        {notice ? (
          <p role="status" className="text-sm text-text-secondary">
            {notice}
          </p>
        ) : null}

        {active ? (
          <div className="flex flex-wrap gap-2">
            {pending ? (
              <>
                <Can scope="proposals:approve">
                  <Button onClick={() => setDialog("approve")}>Banco aprovou</Button>
                </Can>
                <Can scope="proposals:reject">
                  <Button variant="destructive" onClick={() => setDialog("reject")}>
                    Banco recusou
                  </Button>
                </Can>
                <Can scope="proposals:update">
                  <Button variant="outline" onClick={() => setDialog("next")}>
                    Enviar ao próximo banco
                  </Button>
                </Can>
              </>
            ) : null}
            <Can scope="proposals:update">
              <Button variant="outline" onClick={() => setDialog("choose")}>
                Escolher banco
              </Button>
            </Can>
          </div>
        ) : null}
      </Card.Content>

      <StageInputDialog
        kind="amount"
        open={dialog === "approve"}
        title={`${pending?.supplierName ?? "O banco"} aprovou`}
        description="Informe o valor aprovado. O parceiro e o cliente recebem o aviso de aprovação."
        confirmLabel="Registrar aprovação"
        defaultAmount={Number(proposal.requestedAmount) || undefined}
        onConfirm={(approvedAmount) =>
          run({ kind: "decision", decision: "approve", approvedAmount })
        }
        onOpenChange={(open) => (open ? undefined : setDialog(null))}
      />
      <ConfirmDialog
        open={dialog === "next"}
        title="Enviar ao próximo banco?"
        description={`${pending?.supplierName ?? "O banco atual"} ficará como “sem resposta” e a proposta segue para o próximo banco da ordem.`}
        confirmLabel="Enviar ao próximo"
        onConfirm={() => run({ kind: "next" })}
        onOpenChange={() => setDialog(null)}
      />
      <RejectDialog
        open={dialog === "reject"}
        bankName={pending?.supplierName ?? null}
        onConfirm={(reason, note) => run({ kind: "decision", decision: "reject", reason, note })}
        onOpenChange={() => setDialog(null)}
      />
      <ChooseBankDialog
        open={dialog === "choose"}
        lineId={proposalLineId(proposal)}
        currentProductId={pending?.productId ?? null}
        onConfirm={(productId) => run({ kind: "choose", productId })}
        onOpenChange={() => setDialog(null)}
      />
    </Card>
  )
}

function RejectDialog({
  open,
  bankName,
  onConfirm,
  onOpenChange,
}: {
  open: boolean
  bankName: string | null
  onConfirm: (reason: BankRejectionReason, note: string) => Promise<void>
  onOpenChange: (open: boolean) => void
}) {
  const [reason, setReason] = useState<BankRejectionReason | "">("")
  const [note, setNote] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const close = () => {
    setReason("")
    setNote("")
    setError(null)
    onOpenChange(false)
  }

  const submit = async () => {
    if (!reason) {
      setError("Escolha o motivo da recusa.")
      return
    }
    setSaving(true)
    setError(null)
    try {
      await onConfirm(reason, note)
      setReason("")
      setNote("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível registrar a recusa.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : close())}>
      <Dialog.Content showCloseButton className="max-w-md">
        <Dialog.Header>
          <Dialog.Title>{bankName ? `${bankName} recusou` : "Banco recusou"}</Dialog.Title>
          <Dialog.Description>
            A proposta segue para o próximo banco da ordem. Se não houver outro, ela é recusada.
          </Dialog.Description>
        </Dialog.Header>
        <Dialog.Body className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bank-reject-reason">Motivo</Label>
            <NativeSelect
              id="bank-reject-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value as BankRejectionReason | "")}
            >
              <option value="">Selecione o motivo</option>
              {Object.entries(BANK_REJECTION_REASONS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bank-reject-note">Observação (opcional)</Label>
            <textarea
              id="bank-reject-note"
              value={note}
              maxLength={500}
              rows={3}
              onChange={(event) => setNote(event.target.value)}
              className="w-full rounded-md border border-input bg-transparent px-2.5 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15"
            />
          </div>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
        </Dialog.Body>
        <Dialog.Footer>
          <Button type="button" variant="outline" onClick={close}>
            Cancelar
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={saving}
            onClick={() => void submit()}
          >
            {saving ? "Aguarde..." : "Registrar recusa"}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  )
}

function ChooseBankDialog({
  open,
  lineId,
  currentProductId,
  onConfirm,
  onOpenChange,
}: {
  open: boolean
  lineId: string | null
  currentProductId: string | null
  onConfirm: (productId: string) => Promise<void>
  onOpenChange: (open: boolean) => void
}) {
  const { data: lines } = useLineOrder()
  const [productId, setProductId] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // Bancos ativos da linha da proposta, na ordem; sem linha, todos os ativos.
  const options = (lines ?? [])
    .filter((line) => !lineId || line.subclassId === lineId)
    .flatMap((line) =>
      line.products
        .filter((product) => product.isActive && product.supplierActive)
        .map((product) => ({ ...product, lineName: line.name })),
    )
    .filter((product) => product.id !== currentProductId)

  const close = () => {
    setProductId("")
    setError(null)
    onOpenChange(false)
  }

  const submit = async () => {
    if (!productId) {
      setError("Escolha o banco.")
      return
    }
    setSaving(true)
    setError(null)
    try {
      await onConfirm(productId)
      setProductId("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível enviar ao banco.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : close())}>
      <Dialog.Content showCloseButton className="max-w-md">
        <Dialog.Header>
          <Dialog.Title>Escolher banco</Dialog.Title>
          <Dialog.Description>
            A proposta vai para o banco escolhido, fora da ordem. O banco atual, se houver, deixa de
            analisar.
          </Dialog.Description>
        </Dialog.Header>
        <Dialog.Body className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="choose-bank">Banco</Label>
            <NativeSelect
              id="choose-bank"
              value={productId}
              onChange={(event) => setProductId(event.target.value)}
            >
              <option value="">Selecione o banco</option>
              {options.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.linePriority ? `${product.linePriority}º · ` : ""}
                  {product.supplier} · {product.name}
                  {lineId ? "" : ` (${product.lineName})`}
                </option>
              ))}
            </NativeSelect>
            {options.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Nenhum outro banco ativo nesta linha de produto.
              </p>
            ) : null}
          </div>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
        </Dialog.Body>
        <Dialog.Footer>
          <Button type="button" variant="outline" onClick={close}>
            Cancelar
          </Button>
          <Button type="button" disabled={saving} onClick={() => void submit()}>
            {saving ? "Aguarde..." : "Enviar ao banco"}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  )
}
