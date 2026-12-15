"use client"

import { cn } from "cn"
import { FileDownIcon } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"
import { buttonVariants } from "@/components/button"
import { Card } from "@/components/Card"
import { DetailList } from "@/components/detail-list"
import { ErrorNote } from "@/components/error-note"
import { Loading } from "@/components/loading"
import {
  type ConversationMessage,
  type EvidenceAcceptance,
  type ProposalEvidence,
  useProposalEvidence,
} from "@/features/proposals"
import { formatDateTime, formatPhoneIntl, maskDocument } from "@/lib/format"

function signatureLabel(source: EvidenceAcceptance["signatureSource"]): string {
  if (source === "new") return "Desenhada neste aceite"
  if (source === "saved") return "Assinatura salva, confirmada neste aceite"
  return "—"
}

/** Texto exato da versão aceita; aberto na impressão, recolhido na tela. */
function TermTextBlock({
  acceptance,
  printable,
}: {
  acceptance: EvidenceAcceptance
  printable: boolean
}) {
  if (!acceptance.termVersion) {
    return <p className="text-sm text-muted-foreground">Versão do termo não registrada.</p>
  }
  if (!acceptance.term) {
    return (
      <p className="text-sm text-muted-foreground">
        Versão “{acceptance.termVersion}”. O texto desta versão não está guardado no sistema.
      </p>
    )
  }
  const body = (
    <div className="mt-2 whitespace-pre-line rounded-lg border border-border bg-muted/30 p-3 text-xs leading-relaxed text-text-secondary print:border-black/20 print:bg-transparent print:text-black">
      {acceptance.term.text}
    </div>
  )
  if (printable) {
    return (
      <div>
        <p className="text-sm font-medium">
          {acceptance.term.title} · versão {acceptance.termVersion}
        </p>
        {body}
      </div>
    )
  }
  return (
    <details className="group">
      <summary className="cursor-pointer text-sm font-medium text-brand-secondary">
        Ver o texto aceito ({acceptance.term.title} · versão {acceptance.termVersion})
      </summary>
      {body}
    </details>
  )
}

function AcceptanceBlock({
  title,
  description,
  acceptance,
  items,
  signatureSrc,
  printable,
}: {
  title: string
  description: string
  acceptance: EvidenceAcceptance
  items: { label: string; value: ReactNode }[]
  signatureSrc: string | null
  printable: boolean
}) {
  return (
    <section className="flex flex-col gap-3 break-inside-avoid-page">
      <div>
        <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <DetailList
        items={[
          ...items,
          {
            label: "Aceito em",
            value: acceptance.acceptedAt
              ? formatDateTime(acceptance.acceptedAt)
              : "Ainda não aceitou",
          },
          { label: "Endereço IP", value: acceptance.ip ?? "—" },
          { label: "Navegador", value: acceptance.userAgent ?? "—" },
          { label: "Assinatura", value: signatureLabel(acceptance.signatureSource) },
        ]}
      />
      {signatureSrc && acceptance.hasSignature ? (
        <div className="flex h-32 max-w-sm items-center justify-center rounded-lg border border-border bg-muted/40 p-3 print:bg-transparent">
          <img
            alt={`Assinatura de ${acceptance.name}`}
            className="max-h-full max-w-full object-contain"
            src={signatureSrc}
          />
        </div>
      ) : null}
      <TermTextBlock acceptance={acceptance} printable={printable} />
    </section>
  )
}

function ConversationBlock({
  messages,
  printable,
}: {
  messages: ConversationMessage[]
  printable: boolean
}) {
  if (messages.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhuma mensagem guardada para esta proposta (criada no painel ou antes da gravação da
        conversa).
      </p>
    )
  }
  const list = (
    <ol className="mt-2 flex flex-col gap-2">
      {messages.map((message) => {
        const incoming = message.direction === "IN"
        const who = incoming
          ? "Parceiro"
          : message.kind === "notice"
            ? `Aviso ao ${message.to === "partner" ? "parceiro" : "cliente"}`
            : "Bot"
        return (
          <li
            key={message.id}
            className={cn(
              "max-w-[85%] break-inside-avoid rounded-lg px-3 py-2 text-xs leading-relaxed print:max-w-full print:border print:border-black/20",
              incoming
                ? "self-end bg-brand-primary/10 text-text-primary"
                : "self-start bg-muted/50 text-text-secondary",
            )}
          >
            <p className="mb-0.5 text-[11px] font-medium text-text-strong">
              {who} · {formatPhoneIntl(message.phone)} · {formatDateTime(message.at)}
            </p>
            <p className="whitespace-pre-line">{message.text}</p>
          </li>
        )
      })}
    </ol>
  )
  if (printable) return list
  return (
    <details>
      <summary className="cursor-pointer text-sm font-medium text-brand-secondary">
        Ver a conversa ({messages.length} mensagens)
      </summary>
      {list}
    </details>
  )
}

/**
 * F10: quem indicou, quem autorizou, quando, de qual número e com qual texto.
 * `printable` abre todos os textos (página de impressão / PDF).
 */
export function ProposalEvidenceView({
  proposalId,
  evidence,
  printable = false,
}: {
  proposalId: string
  evidence: ProposalEvidence
  printable?: boolean
}) {
  const { partner, client } = evidence
  return (
    <div className="flex flex-col gap-6">
      {partner ? (
        <AcceptanceBlock
          title="Termo do parceiro que indicou"
          description="Assinado na página do termo, pelo link enviado ao WhatsApp do parceiro."
          acceptance={partner}
          printable={printable}
          signatureSrc={`/api/proposals/${proposalId}/partner-signature`}
          items={[
            { label: "Parceiro", value: partner.name },
            { label: "Documento", value: partner.document ? maskDocument(partner.document) : "—" },
            {
              label: "Telefone da conversa",
              value: partner.phone ? formatPhoneIntl(partner.phone) : "—",
            },
            {
              label: "Link enviado em",
              value: partner.linkSentAt ? formatDateTime(partner.linkSentAt) : "—",
            },
          ]}
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          Sem termo do parceiro: a proposta foi criada no painel ou antes do termo por indicação.
        </p>
      )}

      {client ? (
        <AcceptanceBlock
          title="Termo de autorização do cliente"
          description="Aceito na página de aceite, pelo link enviado ao número informado pelo parceiro."
          acceptance={client}
          printable={printable}
          signatureSrc={`/api/proposals/${proposalId}/acceptance-signature`}
          items={[
            { label: "Cliente", value: client.name },
            { label: "Documento", value: client.document ? maskDocument(client.document) : "—" },
            ...(client.signerName ? [{ label: "Assinado por", value: client.signerName }] : []),
            {
              label: "Link enviado para",
              value: client.phone ? formatPhoneIntl(client.phone) : "—",
            },
            {
              label: "Link enviado em",
              value: client.linkSentAt ? formatDateTime(client.linkSentAt) : "—",
            },
          ]}
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          O cliente ainda não recebeu o link de aceite.
        </p>
      )}

      {evidence.operators.length > 0 ? (
        evidence.operators.map((operator) => (
          <AcceptanceBlock
            key={operator.id}
            title="Termo de confidencialidade do operador"
            description="Confirmado antes de receber os dados do cliente, pelo link enviado ao WhatsApp do operador."
            acceptance={operator}
            printable={printable}
            signatureSrc={`/api/proposals/${proposalId}/operator-signature/${operator.id}`}
            items={[
              { label: "Operador", value: operator.name },
              { label: "CPF", value: operator.document ? maskDocument(operator.document) : "—" },
              {
                label: "Link enviado para",
                value: operator.phone ? formatPhoneIntl(operator.phone) : "—",
              },
              {
                label: "Link enviado em",
                value: operator.linkSentAt ? formatDateTime(operator.linkSentAt) : "—",
              },
            ]}
          />
        ))
      ) : (
        <section className="flex flex-col gap-1">
          <h3 className="text-sm font-semibold text-text-primary">Termo do operador</h3>
          <p className="text-sm text-muted-foreground">
            Nenhum operador confirmou o termo desta proposta ainda.
          </p>
        </section>
      )}

      <section className="flex flex-col gap-1">
        <h3 className="text-sm font-semibold text-text-primary">Conversa da indicação</h3>
        <p className="text-xs text-muted-foreground">
          Mensagens trocadas com o parceiro no WhatsApp e os avisos de cada etapa.
        </p>
        <ConversationBlock messages={evidence.conversation} printable={printable} />
      </section>

      <p className="text-xs text-muted-foreground">
        Limite da prova: mostra que o link foi enviado ao número informado pelo parceiro, mas não
        que foi aberto naquele celular.
      </p>
    </div>
  )
}

/** Seção "Comprovantes" do detalhe da proposta. */
export function ProposalEvidenceCard({ proposalId }: { proposalId: string }) {
  const { data: evidence, isLoading, error } = useProposalEvidence(proposalId)
  return (
    <Card>
      <Card.Header>
        <Card.Title>Comprovantes</Card.Title>
        <Card.Description>
          Quem indicou, quem autorizou, quando, de qual número e com qual texto.
        </Card.Description>
        <Card.Action>
          <Link
            className={buttonVariants({ variant: "outline" })}
            href={`/proposals/${proposalId}/comprovantes?imprimir=1`}
            target="_blank"
          >
            <FileDownIcon />
            Baixar PDF
          </Link>
        </Card.Action>
      </Card.Header>
      <Card.Content>
        {isLoading ? <Loading /> : null}
        {error ? <ErrorNote>Não foi possível carregar os comprovantes.</ErrorNote> : null}
        {evidence ? <ProposalEvidenceView proposalId={proposalId} evidence={evidence} /> : null}
      </Card.Content>
    </Card>
  )
}
