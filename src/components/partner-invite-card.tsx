"use client"

import { CheckIcon, CopyIcon, LinkIcon, MessageCircleIcon, RefreshCwIcon } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/button"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { DetailList } from "@/components/detail-list"
import { ErrorNote } from "@/components/error-note"
import { Input } from "@/components/input"
import { StatusBadge } from "@/components/status-badge"
import { inviteMessage, useInvite, useRenewInvite } from "@/features/partners"
import { formatDateTime } from "@/lib/format"
import { Can } from "@/lib/scopes"

interface PartnerInviteProps {
  /** `null`: convite da Creditamos (F31). */
  partnerId: string | null
  /** Nome de quem convida, para a mensagem pronta. */
  inviterName: string | null
  /** Telefone de quem recebe o link para repassar (o próprio parceiro). */
  sendToPhone?: string | null
}

function waLink(phone: string | null | undefined, text: string): string {
  const digits = (phone ?? "").replace(/\D/g, "")
  const number = digits ? (digits.startsWith("55") ? digits : `55${digits}`) : ""
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`
}

/**
 * F30/F31: link de convite para novos parceiros. A equipe gera ou renova o
 * link (o anterior expira) e acompanha aberturas, cadastros e aprovados.
 */
export function PartnerInvite({ partnerId, inviterName, sendToPhone }: PartnerInviteProps) {
  const invite = useInvite(partnerId)
  const renew = useRenewInvite(partnerId)
  const [confirming, setConfirming] = useState(false)
  const [copied, setCopied] = useState<"" | "link" | "message">("")
  const [showHistory, setShowHistory] = useState(false)

  if (invite.isLoading) return <p className="text-sm text-muted-foreground">Carregando…</p>
  if (invite.error || !invite.data) {
    return <ErrorNote>Não foi possível carregar o convite. {invite.error?.message}</ErrorNote>
  }

  const { current, totals, versions, generated } = invite.data
  const message = current ? inviteMessage(current.url, inviterName) : ""

  const copy = async (what: "link" | "message") => {
    if (!current) return
    await navigator.clipboard.writeText(what === "link" ? current.url : message)
    setCopied(what)
    window.setTimeout(() => setCopied(""), 2000)
  }

  return (
    <div className="flex flex-col gap-4">
      {current ? (
        <>
          <div className="flex gap-2 max-sm:flex-col">
            <Input
              readOnly
              value={current.url}
              aria-label="Link de convite"
              onFocus={(event) => event.currentTarget.select()}
              className="text-xs"
            />
            <Button
              type="button"
              variant="outline"
              className="shrink-0"
              onClick={() => void copy("link")}
            >
              {copied === "link" ? <CheckIcon /> : <CopyIcon />}
              {copied === "link" ? "Copiado" : "Copiar link"}
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => void copy("message")}>
              {copied === "message" ? <CheckIcon /> : <CopyIcon />}
              {copied === "message" ? "Mensagem copiada" : "Copiar mensagem"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                window.open(waLink(sendToPhone, message), "_blank", "noopener,noreferrer")
              }
            >
              <MessageCircleIcon />
              {sendToPhone ? "Enviar ao parceiro pelo WhatsApp" : "Enviar pelo WhatsApp"}
            </Button>
            <Can scope="clients:update">
              <Button type="button" variant="ghost" onClick={() => setConfirming(true)}>
                <RefreshCwIcon />
                Renovar link
              </Button>
            </Can>
          </div>
          <p className="text-xs text-text-secondary">
            Gerado em {formatDateTime(current.createdAt)}
            {current.createdBy ? ` por ${current.createdBy}` : ""}.
          </p>
        </>
      ) : (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">
            Ainda não há link de convite. Gere um para mandar
            {inviterName ? ` a ${inviterName}` : ""}.
          </p>
          <Can scope="clients:update">
            <Button type="button" onClick={() => renew.mutate()} disabled={renew.isPending}>
              <LinkIcon />
              {renew.isPending ? "Gerando..." : "Gerar link de convite"}
            </Button>
          </Can>
        </div>
      )}

      {renew.error && !confirming ? (
        <ErrorNote>Não foi possível gerar o link. {renew.error.message}</ErrorNote>
      ) : null}

      <DetailList
        items={[
          { label: "Link gerado", value: `${generated} ${generated === 1 ? "vez" : "vezes"}` },
          { label: "Aberturas", value: String(totals.opens) },
          { label: "Cadastros", value: String(totals.signups) },
          { label: "Aprovados como parceiros", value: String(totals.approved) },
          ...(totals.expiredOpens
            ? [{ label: "Acessos a links expirados", value: String(totals.expiredOpens) }]
            : []),
        ]}
      />

      {versions.length > 1 ? (
        <div className="flex flex-col gap-2">
          <button
            type="button"
            className="self-start text-sm text-primary hover:underline"
            onClick={() => setShowHistory((value) => !value)}
          >
            {showHistory ? "Esconder histórico" : `Ver histórico (${versions.length} links)`}
          </button>
          {showHistory ? (
            <ul className="flex flex-col divide-y divide-border rounded-md border border-border text-sm">
              {versions.map((version) => (
                <li key={version.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3">
                  <StatusBadge tone={version.status === "ACTIVE" ? "success" : "muted"}>
                    {version.status === "ACTIVE" ? "Em uso" : "Expirado"}
                  </StatusBadge>
                  <span className="text-text-secondary">
                    {formatDateTime(version.createdAt)}
                    {version.createdBy ? ` · ${version.createdBy}` : ""}
                  </span>
                  <span className="ml-auto text-text-secondary tabular-nums">
                    {version.opens} aberturas · {version.signups} cadastros · {version.approved}{" "}
                    aprovados
                    {version.expiredOpens ? ` · ${version.expiredOpens} após expirar` : ""}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <ConfirmDialog
        open={confirming}
        title="Renovar o link de convite?"
        description="O link atual deixa de valer: quem abrir verá que o convite expirou. Os números do link antigo continuam no histórico."
        confirmLabel="Renovar link"
        loading={renew.isPending}
        onConfirm={async () => {
          await renew.mutateAsync()
          setConfirming(false)
        }}
        onOpenChange={setConfirming}
      />
    </div>
  )
}
