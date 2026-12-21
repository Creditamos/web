"use client"

import { cn } from "cn"
import Link from "next/link"
import { useCallback, useState } from "react"
import { Button } from "@/components/button"
import { Card } from "@/components/Card"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { ErrorNote } from "@/components/error-note"
import { Loading } from "@/components/loading"
import { ReleaseIndicationDialog } from "@/components/release-indication-dialog"
import { Toast } from "@/components/toast"
import {
  type BlockedIndication,
  type PartnerBotActivity,
  useCancelRelease,
  usePartnerBotActivity,
} from "@/features/partners"
import { formatDateTime, formatPhoneIntl, maskDocument } from "@/lib/format"
import { Can } from "@/lib/scopes"

function Conversation({ messages }: { messages: PartnerBotActivity["messages"] }) {
  if (messages.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhuma mensagem guardada.</p>
  }
  return (
    <details>
      <summary className="cursor-pointer text-sm font-medium text-brand-secondary">
        Ver a conversa ({messages.length === 1 ? "1 mensagem" : `${messages.length} mensagens`})
      </summary>
      <ol className="mt-2 flex max-h-[32rem] flex-col gap-2 overflow-y-auto pe-1">
        {messages.map((message) => {
          const incoming = message.direction === "IN"
          return (
            <li
              key={message.id}
              className={cn(
                "max-w-[85%] rounded-lg px-3 py-2 text-xs leading-relaxed",
                incoming
                  ? "self-end bg-brand-primary/10 text-text-primary"
                  : "self-start bg-muted/50 text-text-secondary",
              )}
            >
              <p className="mb-0.5 text-[11px] font-medium text-text-strong">
                {incoming ? "Parceiro" : "Bot"} · {formatDateTime(message.at)}
              </p>
              <p className="whitespace-pre-line [overflow-wrap:anywhere]">{message.text}</p>
            </li>
          )
        })}
      </ol>
    </details>
  )
}

/** F55: quem é o cliente, com quem ele está e a situação da liberação. */
function BlockedItem({
  item,
  onRelease,
  onCancel,
}: {
  item: BlockedIndication
  onRelease: () => void
  onCancel: (releaseId: string) => void
}) {
  const { client, release } = item
  const open = release && !release.usedAt
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2.5">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="font-medium text-text-primary">{maskDocument(item.document)}</span>
        <span className="text-xs text-muted-foreground">
          {client ? (
            <>
              <Link href={`/clients/${client.id}`} className="text-primary hover:underline">
                {client.name}
              </Link>
              , na rede de {client.agentName ?? "ninguém"}
            </>
          ) : (
            "Cadastro desativado"
          )}
        </span>
        <span className="text-xs text-muted-foreground">
          {item.attempts === 1 ? "1 tentativa" : `${item.attempts} tentativas`}, a última em{" "}
          {formatDateTime(item.lastAt)}
        </span>
        {release ? (
          <span className="text-xs text-text-secondary">
            Liberada{release.by ? ` por ${release.by}` : ""} em {formatDateTime(release.at)}
            {release.transferred ? ", com transferência do cliente" : ""}.{" "}
            {release.usedAt ? (
              release.proposalId ? (
                <Link
                  href={`/proposals/${release.proposalId}`}
                  className="text-primary hover:underline"
                >
                  Usada em {formatDateTime(release.usedAt)}
                </Link>
              ) : (
                `Usada em ${formatDateTime(release.usedAt)}`
              )
            ) : (
              "Ainda não usada."
            )}
          </span>
        ) : null}
      </div>
      <Can scope="clients:release">
        {open ? (
          <Button variant="outline" size="sm" onClick={() => onCancel(release.id)}>
            Desfazer liberação
          </Button>
        ) : client ? (
          <Button variant="outline" size="sm" onClick={onRelease}>
            Liberar indicação
          </Button>
        ) : null}
      </Can>
    </li>
  )
}

function Activity({
  activity,
  partnerId,
  partnerName,
}: {
  activity: PartnerBotActivity
  partnerId: string
  partnerName: string
}) {
  const [releasing, setReleasing] = useState<BlockedIndication | null>(null)
  const [cancelling, setCancelling] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const cancelRelease = useCancelRelease(partnerId)
  const closeMessage = useCallback(() => setMessage(null), [])
  return (
    <div className="flex flex-col gap-6">
      <ReleaseIndicationDialog
        partnerId={partnerId}
        partnerName={partnerName}
        item={releasing}
        onClose={() => setReleasing(null)}
        onReleased={(notified) => {
          setReleasing(null)
          setMessage(
            notified
              ? "Indicação liberada. O parceiro foi avisado no WhatsApp."
              : "Indicação liberada, mas o aviso no WhatsApp não saiu. Avise o parceiro.",
          )
        }}
      />
      <ConfirmDialog
        open={cancelling !== null}
        title="Desfazer liberação"
        description="O parceiro volta a ser bloqueado neste CPF ou CNPJ. Se o cliente foi transferido, ele continua na rede do parceiro."
        confirmLabel="Desfazer liberação"
        onConfirm={async () => {
          if (!cancelling) return
          await cancelRelease.mutateAsync(cancelling)
          setCancelling(null)
        }}
        onOpenChange={(open) => (open ? undefined : setCancelling(null))}
      />
      <Toast open={message !== null} message={message ?? ""} onClose={closeMessage} />
      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-text-primary">Indicações bloqueadas</h3>
        <p className="text-xs text-muted-foreground">
          CPF ou CNPJ que já tinha cadastro quando ele tentou indicar, nos últimos 90 dias.
        </p>
        {activity.blocked.length ? (
          <ul className="divide-y divide-border rounded-md border border-border text-sm">
            {activity.blocked.map((item) => (
              <BlockedItem
                key={item.document}
                item={item}
                onRelease={() => setReleasing(item)}
                onCancel={(releaseId) => setCancelling(releaseId)}
              />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Nenhuma tentativa bloqueada.</p>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-text-primary">Telefones repetidos</h3>
        <p className="text-xs text-muted-foreground">
          Telefone informado para mais de um cliente, ou igual ao do parceiro. Pode ser família ou
          mais de uma empresa do mesmo dono: confira antes de concluir.
        </p>
        {activity.phones.length ? (
          <ul className="divide-y divide-border rounded-md border border-border text-sm">
            {activity.phones.map((item) => (
              <li key={item.phone} className="flex flex-col gap-0.5 px-3 py-2">
                <span className="font-medium text-text-primary">
                  {formatPhoneIntl(item.phone)}
                  {item.ownPhone ? (
                    <span className="text-status-awaiting-fg"> (telefone do próprio parceiro)</span>
                  ) : null}
                </span>
                <span className="text-xs text-muted-foreground">{item.clients.join(", ")}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Nenhum telefone repetido.</p>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-text-primary">Conversa com o bot</h3>
        <p className="text-xs text-muted-foreground">
          Mensagens mais recentes no WhatsApp do cadastro, até 300.
        </p>
        <Conversation messages={activity.messages} />
      </section>
    </div>
  )
}

/** F54: o que o gestor consulta quando desconfia de uma indicação. */
export function PartnerBotActivityCard({
  partnerId,
  partnerName,
}: {
  partnerId: string
  partnerName: string
}) {
  const { data, isLoading, error } = usePartnerBotActivity(partnerId)
  return (
    <Card>
      <Card.Header>
        <div>
          <Card.Title>Atividade no bot</Card.Title>
          <Card.Description>
            Conversa no WhatsApp, indicações bloqueadas e telefones repetidos.
          </Card.Description>
        </div>
      </Card.Header>
      <Card.Content>
        {isLoading ? <Loading /> : null}
        {error ? <ErrorNote>Não foi possível carregar a atividade no bot.</ErrorNote> : null}
        {data ? <Activity activity={data} partnerId={partnerId} partnerName={partnerName} /> : null}
      </Card.Content>
    </Card>
  )
}
