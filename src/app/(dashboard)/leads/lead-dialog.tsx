"use client"

import { ExternalLinkIcon, FileTextIcon, MessageCircleIcon } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"
import { Button } from "@/components/button"
import { Dialog } from "@/components/Dialog"
import { DetailList } from "@/components/detail-list"
import { ErrorNote } from "@/components/error-note"
import { NativeSelect } from "@/components/select-native"
import { StatusBadge } from "@/components/status-badge"
import {
  LEAD_KIND_LABELS,
  LEAD_STATUS_LABELS,
  LEAD_STATUS_TONES,
  LEAD_STATUSES,
  type Lead,
  type LeadStatus,
  PERSON_TYPE_LABELS,
  useUpdateLead,
} from "@/features/leads"
import { formatDateTime, maskDocument, maskPhone } from "@/lib/format"
import { Can } from "@/lib/scopes"
import { LeadApproval } from "./lead-approval"

interface LeadDialogProps {
  lead: Lead | null
  onClose: () => void
}

function formatSize(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

/** Detalhe de um contato do site: dados, campos do formulário, anexos e atendimento. */

/** Formulários de quem quer ser parceiro: parceiro, transportadoras e associações (F59). */
const PARTNER_KINDS: ReadonlySet<string> = new Set(["PARTNER", "FLEET", "ASSOCIATION"])

export function LeadDialog({ lead, onClose }: LeadDialogProps) {
  const update = useUpdateLead()
  const [status, setStatus] = useState<LeadStatus>("NEW")
  const [notes, setNotes] = useState("")

  // Reinicia o formulário só ao abrir outro contato.
  useEffect(() => {
    if (!lead) return
    setStatus(lead.status)
    setNotes(lead.notes ?? "")
    update.reset()
  }, [lead?.id])

  if (!lead) return null

  const changed = status !== lead.status || notes.trim() !== (lead.notes ?? "")
  const whatsapp = `https://wa.me/55${lead.phone.replace(/^55(?=\d{10,11}$)/, "")}`

  const details = [
    {
      label: "Status",
      value: (
        <StatusBadge tone={LEAD_STATUS_TONES[lead.status]}>
          {LEAD_STATUS_LABELS[lead.status]}
        </StatusBadge>
      ),
    },
    { label: "Recebido em", value: formatDateTime(lead.createdAt) },
    ...(lead.invited
      ? [
          {
            label: "Convite",
            value: lead.inviter ? (
              <Link href={`/partners/${lead.inviter.id}`} className="text-primary hover:underline">
                {lead.inviter.name}
              </Link>
            ) : (
              "Convite da Creditamos"
            ),
          },
        ]
      : []),
    ...(lead.personType ? [{ label: "Perfil", value: PERSON_TYPE_LABELS[lead.personType] }] : []),
    ...(lead.documentNumber
      ? [{ label: "CPF/CNPJ", value: maskDocument(lead.documentNumber) }]
      : []),
    {
      label: "WhatsApp",
      value: (
        <a
          className="text-brand-primary underline-offset-4 hover:underline"
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
        >
          {maskPhone(lead.phone)}
        </a>
      ),
    },
    ...(lead.email
      ? [
          {
            label: "E-mail",
            value: (
              <a
                className="text-brand-primary underline-offset-4 hover:underline"
                href={`mailto:${lead.email}`}
              >
                {lead.email}
              </a>
            ),
          },
        ]
      : []),
    ...(lead.sourcePage ? [{ label: "Página", value: lead.sourcePage }] : []),
    ...lead.fields.map((field) => ({ label: field.label, value: field.value })),
  ]

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <Dialog.Content showCloseButton className="max-w-xl">
        <Dialog.Header>
          <Dialog.Title>{lead.name}</Dialog.Title>
          <Dialog.Description>{LEAD_KIND_LABELS[lead.kind]}</Dialog.Description>
        </Dialog.Header>

        <Dialog.Body className="flex max-h-[calc(100dvh-160px)] flex-col gap-5">
          <DetailList items={details} />

          {lead.message ? (
            <section className="flex flex-col gap-1.5">
              <h3 className="text-sm font-semibold text-text-primary">Mensagem</h3>
              <p className="rounded-md bg-bg-subtle p-3 text-sm whitespace-pre-wrap text-text-secondary">
                {lead.message}
              </p>
            </section>
          ) : null}

          {lead.documents.length ? (
            <section className="flex flex-col gap-1.5">
              <h3 className="text-sm font-semibold text-text-primary">
                Documentos ({lead.documents.length})
              </h3>
              <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
                {lead.documents.map((doc) => (
                  <li key={doc.url}>
                    <a
                      className="flex items-center gap-3 px-3 py-2.5 text-sm hover:bg-bg-subtle"
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <FileTextIcon className="size-4 shrink-0 text-text-secondary" aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-text-primary">{doc.label}</span>
                        <span className="block truncate text-xs text-text-secondary">
                          {doc.fileName} · {formatSize(doc.size)}
                        </span>
                      </span>
                      <ExternalLinkIcon
                        className="size-4 shrink-0 text-text-secondary"
                        aria-hidden
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {PARTNER_KINDS.has(lead.kind) || lead.invited || lead.client ? (
            <LeadApproval lead={lead} />
          ) : null}

          <form
            className="flex flex-col gap-3 border-t border-border pt-4"
            onSubmit={(event) => {
              event.preventDefault()
              update.mutate({ id: lead.id, input: { status, notes: notes.trim() } })
            }}
          >
            <h3 className="text-sm font-semibold text-text-primary">Atendimento</h3>
            <div className="flex flex-col gap-1.5 text-sm text-text-secondary">
              <label htmlFor="lead-status">Status</label>
              <NativeSelect
                id="lead-status"
                value={status}
                onChange={(event) => setStatus(event.target.value as LeadStatus)}
              >
                {LEAD_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {LEAD_STATUS_LABELS[value]}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <label className="flex flex-col gap-1.5 text-sm text-text-secondary">
              Anotações
              <textarea
                className="min-h-24 w-full rounded-md border border-input bg-transparent px-2.5 py-2 text-sm text-text-primary shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15"
                maxLength={4000}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Ex.: liguei, enviou a proposta, aguarda retorno…"
                value={notes}
              />
            </label>
            {update.error ? (
              <ErrorNote>Não foi possível salvar. {update.error.message}</ErrorNote>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button
                variant="outline"
                type="button"
                onClick={() => window.open(whatsapp, "_blank", "noopener")}
              >
                <MessageCircleIcon className="size-4" aria-hidden />
                Abrir WhatsApp
              </Button>
              <div className="flex items-center gap-3">
                {update.isSuccess && !changed ? (
                  <span className="text-sm text-status-approved-fg" role="status">
                    Salvo
                  </span>
                ) : null}
                <Can scope="leads:update">
                  <Button type="submit" disabled={!changed || update.isPending}>
                    {update.isPending ? "Salvando..." : "Salvar atendimento"}
                  </Button>
                </Can>
              </div>
            </div>
          </form>
        </Dialog.Body>
      </Dialog.Content>
    </Dialog>
  )
}
