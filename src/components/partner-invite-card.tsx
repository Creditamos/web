"use client"

import { cn } from "cn"
import {
  CheckIcon,
  ChevronRightIcon,
  CopyIcon,
  EyeIcon,
  HistoryIcon,
  LinkIcon,
  MessageCircleIcon,
  RefreshCwIcon,
  SendIcon,
  UserCheckIcon,
  UserPlusIcon,
} from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/button"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { ErrorNote } from "@/components/error-note"
import { Input } from "@/components/input"
import { Skeleton } from "@/components/skeleton"
import { StatusBadge } from "@/components/status-badge"
import {
  type InviteLinkVersion,
  type InviteMetrics,
  inviteMessage,
  useInvite,
  useRenewInvite,
} from "@/features/partners"
import { formatDateTime } from "@/lib/format"
import { Can } from "@/lib/scopes"

interface PartnerInviteProps {
  /** `null`: convite da Creditamos (F31). */
  partnerId: string | null
  /** Nome de quem convida, para a mensagem pronta. */
  inviterName: string | null
  /** Telefone de quem recebe o link para repassar (o próprio parceiro). */
  sendToPhone?: string | null
  /** `compact`: uma coluna, para caber num modal. */
  variant?: "panel" | "compact"
}

function waLink(phone: string | null | undefined, text: string): string {
  const digits = (phone ?? "").replace(/\D/g, "")
  const number = digits ? (digits.startsWith("55") ? digits : `55${digits}`) : ""
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`
}

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`
}

/** Taxa de uma etapa sobre a anterior; `null` quando a anterior está zerada. */
function rate(part: number, whole: number): number | null {
  return whole > 0 ? Math.round((part / whole) * 100) : null
}

/**
 * F30/F31: link de convite para novos parceiros. A equipe gera ou renova o
 * link (o anterior expira) e acompanha o funil: aberturas, cadastros e
 * aprovados.
 */
export function PartnerInvite({
  partnerId,
  inviterName,
  sendToPhone,
  variant = "panel",
}: PartnerInviteProps) {
  const invite = useInvite(partnerId)
  const renew = useRenewInvite(partnerId)
  const [confirming, setConfirming] = useState(false)
  const [copied, setCopied] = useState<"" | "link" | "message">("")
  const [showHistory, setShowHistory] = useState(false)
  const compact = variant === "compact"

  if (invite.isLoading) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }
  if (invite.error || !invite.data) {
    return <ErrorNote>Não foi possível carregar o convite. {invite.error?.message}</ErrorNote>
  }

  const { current, totals, versions, generated } = invite.data

  if (!current) {
    return (
      <InviteEmpty
        compact={compact}
        inviterName={inviterName}
        pending={renew.isPending}
        error={renew.error?.message}
        onGenerate={() => renew.mutate()}
        hasHistory={versions.length > 0}
      />
    )
  }

  const message = inviteMessage(current.url, inviterName)
  const copy = async (what: "link" | "message") => {
    await navigator.clipboard.writeText(what === "link" ? current.url : message)
    setCopied(what)
    window.setTimeout(() => setCopied(""), 2000)
  }

  const share = (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2">
          <span className="text-sm font-semibold text-text-primary">Link 1 · Apresentação</span>
          <StatusBadge tone="success">Ativo</StatusBadge>
        </span>
        <span className="text-xs text-text-secondary">
          Gerado {plural(generated, "vez", "vezes")}
        </span>
      </div>
      <div className="flex gap-2 max-sm:flex-col">
        <Input
          readOnly
          value={current.url}
          aria-label="Link 1, de apresentação"
          onFocus={(event) => event.currentTarget.select()}
          className="font-mono text-xs"
        />
        <Button type="button" className="shrink-0" onClick={() => void copy("link")}>
          {copied === "link" ? <CheckIcon /> : <CopyIcon />}
          {copied === "link" ? "Copiado" : "Copiar link"}
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => window.open(waLink(sendToPhone, message), "_blank", "noopener,noreferrer")}
        >
          <MessageCircleIcon />
          {sendToPhone ? "Enviar ao parceiro" : "Enviar pelo WhatsApp"}
        </Button>
        <Button type="button" variant="outline" onClick={() => void copy("message")}>
          {copied === "message" ? <CheckIcon /> : <CopyIcon />}
          {copied === "message" ? "Mensagem copiada" : "Copiar mensagem"}
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-secondary">
        <span>
          Atual de {formatDateTime(current.createdAt)}
          {current.createdBy ? `, por ${current.createdBy}` : ""}
        </span>
        <Can scope="clients:update">
          <button
            type="button"
            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            onClick={() => setConfirming(true)}
          >
            <RefreshCwIcon className="size-3.5" aria-hidden />
            Renovar link
          </button>
        </Can>
        {versions.length > 1 ? (
          <button
            type="button"
            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            onClick={() => setShowHistory((value) => !value)}
            aria-expanded={showHistory}
          >
            <HistoryIcon className="size-3.5" aria-hidden />
            {showHistory ? "Esconder histórico" : `Histórico (${versions.length} links)`}
          </button>
        ) : null}
      </div>
    </div>
  )

  return (
    <div className="flex flex-col gap-5">
      <div
        className={cn(
          "grid gap-6",
          !compact && "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start",
        )}
      >
        {share}
        <InviteFunnel totals={totals} />
      </div>

      {showHistory ? <InviteHistory versions={versions} /> : null}

      {renew.error && !confirming ? (
        <ErrorNote>Não foi possível gerar o link. {renew.error.message}</ErrorNote>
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

/** Funil do convite: quem abriu, quem se cadastrou e quem virou parceiro. */
function InviteFunnel({ totals }: { totals: InviteMetrics }) {
  const steps = [
    {
      icon: EyeIcon,
      label: "Aberturas",
      value: totals.opens,
      note: totals.opens === 1 ? "pessoa abriu o link" : "pessoas abriram o link",
    },
    {
      icon: UserPlusIcon,
      label: "Cadastros",
      value: totals.signups,
      note:
        rate(totals.signups, totals.opens) === null
          ? "enviados pelo formulário"
          : `${rate(totals.signups, totals.opens)}% de quem abriu`,
    },
    {
      icon: UserCheckIcon,
      label: "Aprovados",
      value: totals.approved,
      note:
        rate(totals.approved, totals.signups) === null
          ? "viraram parceiros"
          : `${rate(totals.approved, totals.signups)}% dos cadastros`,
    },
  ]
  const pending = totals.signups - totals.approved

  return (
    <div className="flex flex-col gap-2">
      <ol className="grid grid-cols-3 overflow-hidden rounded-[12px] border border-border-default bg-bg-subtle/40">
        {steps.map((step, index) => (
          <li
            key={step.label}
            className={cn(
              "relative flex min-w-0 flex-col gap-1 px-3 py-3.5 sm:px-5 sm:py-4",
              index > 0 && "border-l border-border-default",
            )}
          >
            {index > 0 ? (
              <ChevronRightIcon
                className="absolute top-1/2 -left-[9px] size-4 -translate-y-1/2 rounded-full border border-border-default bg-white text-text-placeholder"
                aria-hidden
              />
            ) : null}
            <span className="flex items-center gap-1.5 text-xs font-medium text-text-secondary">
              <step.icon className="size-3.5 shrink-0" aria-hidden />
              {step.label}
            </span>
            <span className="text-2xl leading-none font-bold text-text-primary tabular-nums sm:text-[28px]">
              {step.value}
            </span>
            <span className="text-xs leading-4 text-text-secondary">{step.note}</span>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-x-4 gap-y-1 px-1 text-xs text-text-secondary">
        {pending > 0 ? (
          <span className="font-medium text-status-awaiting-fg">
            {plural(pending, "cadastro aguarda", "cadastros aguardam")} aprovação em Contatos
          </span>
        ) : null}
        {totals.expiredOpens ? (
          <span>{plural(totals.expiredOpens, "acesso", "acessos")} por links já expirados</span>
        ) : null}
      </div>
    </div>
  )
}

function InviteHistory({ versions }: { versions: InviteLinkVersion[] }) {
  return (
    <ul className="flex flex-col divide-y divide-border rounded-[12px] border border-border-default text-sm">
      {versions.map((version) => (
        <li key={version.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
          <StatusBadge tone={version.status === "ACTIVE" ? "success" : "muted"}>
            {version.status === "ACTIVE" ? "Em uso" : "Expirado"}
          </StatusBadge>
          <span className="text-text-secondary">
            {formatDateTime(version.createdAt)}
            {version.createdBy ? ` · ${version.createdBy}` : ""}
          </span>
          <span className="ml-auto text-xs text-text-secondary tabular-nums">
            {version.opens} aberturas · {version.signups} cadastros · {version.approved} aprovados
            {version.expiredOpens ? ` · ${version.expiredOpens} após expirar` : ""}
          </span>
        </li>
      ))}
    </ul>
  )
}

/** Sem link ainda: explica o fluxo em três passos e chama para gerar. */
function InviteEmpty({
  compact,
  inviterName,
  pending,
  error,
  onGenerate,
  hasHistory,
}: {
  compact: boolean
  inviterName: string | null
  pending: boolean
  error?: string
  onGenerate: () => void
  hasHistory: boolean
}) {
  const steps = [
    { icon: SendIcon, title: "Gere e envie", text: "Mande o link pelo WhatsApp." },
    {
      icon: UserPlusIcon,
      title: "A pessoa se cadastra",
      text: inviterName ? "Chega em Contatos já ligada a este parceiro." : "Chega em Contatos.",
    },
    {
      icon: UserCheckIcon,
      title: "A equipe aprova",
      text: inviterName
        ? "O Link 2 vai pelo WhatsApp e, completo, ele entra na rede deste parceiro."
        : "O Link 2 vai pelo WhatsApp para completar o cadastro.",
    },
  ]
  return (
    <div
      className={cn(
        "grid gap-5",
        !compact && "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center",
      )}
    >
      <div className="flex flex-col items-start gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-status-approved-bg text-status-approved-fg">
          <LinkIcon className="size-5" aria-hidden />
        </span>
        <div>
          <p className="text-base font-semibold text-text-primary">
            {hasHistory ? "Nenhum link ativo" : "Nenhum link gerado ainda"}
          </p>
          <p className="text-sm text-text-secondary">
            {inviterName
              ? `Gere o link de ${inviterName} para ele convidar a rede dele.`
              : "Gere o link da Creditamos para convidar novos parceiros."}
          </p>
        </div>
        <Can scope="clients:update">
          <Button type="button" onClick={onGenerate} disabled={pending}>
            <LinkIcon />
            {pending ? "Gerando..." : "Gerar link de convite"}
          </Button>
        </Can>
        {error ? <ErrorNote>Não foi possível gerar o link. {error}</ErrorNote> : null}
      </div>
      <ol className="grid gap-3 sm:grid-cols-3">
        {steps.map((step, index) => (
          <li
            key={step.title}
            className="flex flex-col gap-1.5 rounded-[12px] border border-dashed border-border-default px-4 py-3.5"
          >
            <span className="flex items-center gap-2 text-xs font-medium text-text-secondary">
              <span className="flex size-5 items-center justify-center rounded-full bg-bg-subtle text-[11px] font-semibold text-text-primary">
                {index + 1}
              </span>
              <step.icon className="size-3.5" aria-hidden />
            </span>
            <span className="text-sm font-semibold text-text-primary">{step.title}</span>
            <span className="text-xs leading-4 text-text-secondary">{step.text}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
