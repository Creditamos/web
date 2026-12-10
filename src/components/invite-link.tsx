"use client"

import { CheckIcon, CopyIcon, MailCheckIcon, MailWarningIcon } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/button"
import { Input } from "@/components/input"
import type { InviteResult } from "@/features/users"

/** A API devolve só o caminho quando não conhece a URL pública do painel. */
export function absoluteInviteUrl(inviteUrl: string): string {
  if (/^https?:\/\//.test(inviteUrl)) return inviteUrl
  return typeof window === "undefined" ? inviteUrl : `${window.location.origin}${inviteUrl}`
}

/** P29: resultado do convite — se o e-mail saiu e o link para copiar. */
export function InviteLink({
  result,
  stacked = false,
}: {
  result: InviteResult
  /** Campo e botão um embaixo do outro (cartões estreitos). */
  stacked?: boolean
}) {
  const [copied, setCopied] = useState(false)
  const url = absoluteInviteUrl(result.inviteUrl)

  const copy = async () => {
    await navigator.clipboard.writeText(url)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="flex flex-col gap-3">
      {result.emailSent ? (
        <p className="flex items-start gap-2 rounded-[10px] bg-status-approved-bg px-3 py-2.5 text-sm text-text-primary">
          <MailCheckIcon className="mt-0.5 size-4 shrink-0 text-status-approved-fg" />
          <span>
            Enviamos o convite para <strong className="font-semibold">{result.user.email}</strong>.
            Se a pessoa não encontrar o e-mail, mande o link abaixo.
          </span>
        </p>
      ) : (
        <p className="flex items-start gap-2 rounded-[10px] bg-status-awaiting-bg px-3 py-2.5 text-sm text-status-awaiting-fg">
          <MailWarningIcon className="mt-0.5 size-4 shrink-0" />
          <span>
            O e-mail não foi enviado (envio de e-mail não configurado ou indisponível). Copie o link
            e mande para <strong className="font-semibold">{result.user.email}</strong>.
          </span>
        </p>
      )}
      <div className={stacked ? "flex flex-col gap-2" : "flex gap-2"}>
        <Input
          readOnly
          value={url}
          aria-label="Link do convite"
          onFocus={(e) => e.currentTarget.select()}
          className="text-xs"
        />
        <Button type="button" variant="outline" onClick={() => void copy()} className="shrink-0">
          {copied ? <CheckIcon /> : <CopyIcon />}
          {copied ? "Copiado" : "Copiar"}
        </Button>
      </div>
      {result.user.inviteExpiresAt ? (
        <p className="text-xs text-text-secondary">
          O link vale até{" "}
          {new Date(result.user.inviteExpiresAt).toLocaleString("pt-BR", {
            dateStyle: "short",
            timeStyle: "short",
          })}{" "}
          e só pode ser usado uma vez.
        </p>
      ) : null}
    </div>
  )
}
