"use client"

import { TrashIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { use, useState } from "react"
import { Alert } from "@/components/alert"
import { BackLink } from "@/components/back-link"
import { Button } from "@/components/button"
import { Card } from "@/components/Card"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { DetailList } from "@/components/detail-list"
import { ErrorNote } from "@/components/error-note"
import { Label } from "@/components/label"
import { Loading } from "@/components/loading"
import { PageHeader } from "@/components/page-header"
import { ProposalBanks } from "@/components/proposal-banks"
import { ProposalEvidenceCard } from "@/components/proposal-evidence"
import { NativeSelect } from "@/components/select-native"
import { StageInputDialog } from "@/components/stage-input-dialog"
import { StatusBadge } from "@/components/status-badge"
import { useOperators } from "@/features/operators"
import {
  ansBand,
  type CreditProposal,
  HEALTH_CNPJ_AGE_LABELS,
  HEALTH_PLAN_LABELS,
  HEALTH_RELATION_LABELS,
  healthAge,
  isHealthProposal,
  type OperatorTermState,
  PROPOSAL_STATUS_TONES,
  PROPOSAL_TRANSITIONS,
  type ProposalEvent,
  type ProposalStatusEnum,
  proposalCode,
  proposalEventLabel,
  proposalEventSummary,
  proposalLineName,
  proposalOperatorName,
  proposalPartnerName,
  proposalProductName,
  proposalRepresentativeName,
  proposalStatusLabel,
  proposalSupplierName,
  proposalTransitionLabel,
  proposalTransitionScope,
  useAttachQuoteDocument,
  useDeleteProposal,
  useProposal,
  useUpdateProposalOperator,
  useUpdateProposalStatus,
  vehicleAgeLabel,
  vehicleShare,
} from "@/features/proposals"
import {
  formatCurrency,
  formatDateOnly,
  formatDateTime,
  formatPhoneIntl,
  formatRequestedAmount,
  maskDocument,
} from "@/lib/format"
import { Can } from "@/lib/scopes"

/** O que o parceiro informou do veículo (F14, F52, F53). Só aparece o que foi respondido. */
function VehicleSection({ proposal }: { proposal: CreditProposal }) {
  const documents = proposal.vehicleDocuments ?? []
  const corporate = proposal.client.personType === "CORPORATE"
  const items = [
    ...(proposal.vehicleModel ? [{ label: "Marca e modelo", value: proposal.vehicleModel }] : []),
    ...(proposal.vehicleYear
      ? [
          {
            label: "Ano de fabricação",
            value: `${proposal.vehicleYear} (${vehicleAgeLabel(proposal.vehicleYear)})`,
          },
        ]
      : []),
    ...(proposal.licensePlate ? [{ label: "Placa", value: proposal.licensePlate }] : []),
    // Propostas antigas do Refinanciamento: dono e valor do veículo não são mais perguntados.
    ...(proposal.vehicleOwner
      ? [
          {
            label: "No nome de",
            value:
              proposal.vehicleOwner === "RELATIVE"
                ? "De parente de 1º grau"
                : corporate
                  ? "Da empresa"
                  : "Do cliente",
          },
        ]
      : []),
    ...(proposal.vehiclePaidOff ? [{ label: "Quitado, sem restrições", value: "Sim" }] : []),
    ...(proposal.vehicleValue
      ? [
          { label: "Valor estimado do veículo", value: formatCurrency(proposal.vehicleValue) },
          {
            label: "Pedido sobre o valor do veículo",
            value: `${formatCurrency(proposal.requestedAmount)} de ${formatCurrency(proposal.vehicleValue)}, ${vehicleShare(proposal.requestedAmount, proposal.vehicleValue)}%`,
          },
        ]
      : []),
  ]
  if (items.length === 0 && documents.length === 0) return null
  return (
    <div className="mt-4">
      <p className="mb-1 text-sm font-semibold text-text-primary">Veículo</p>
      {items.length ? <DetailList items={items} /> : null}
      {documents.length ? (
        <div className="mt-4 space-y-2 border-t border-border pt-4">
          <p className="text-sm font-medium text-foreground">Documento do veículo</p>
          <ul className="space-y-1">
            {documents.map((document, index) => (
              <li
                key={`${document.at}-${document.name}`}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <a
                  href={`/api/proposals/${proposal.id}/vehicle-documents/${index}`}
                  target="_blank"
                  rel="noreferrer"
                  className="min-w-0 text-sm font-medium [overflow-wrap:anywhere] text-primary hover:text-primary/80"
                >
                  {document.name}
                </a>
                <span className="text-xs text-muted-foreground">
                  Recebido em {formatDateTime(document.at)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

/** F24: respostas do Seguro Saúde (pessoas, idades e faixas da ANS). */
function HealthQuoteSection({ proposal }: { proposal: CreditProposal }) {
  const quote = proposal.healthQuote
  if (!quote) return null
  const hidden = quote.livesCount - quote.lives.length
  return (
    <div className="space-y-4">
      <DetailList
        items={[
          { label: "Para quem é o plano", value: HEALTH_PLAN_LABELS[quote.planFor] },
          { label: "Cidade do plano", value: `${quote.city}/${quote.state}` },
          { label: "Pessoas no plano", value: String(quote.livesCount) },
          ...(quote.cnpjAge
            ? [{ label: "CNPJ aberto há", value: HEALTH_CNPJ_AGE_LABELS[quote.cnpjAge] }]
            : []),
          { label: "Plano atual", value: quote.currentPlan ?? "Não tem" },
          { label: "Acomodação", value: quote.room === "PRIVATE" ? "Apartamento" : "Enfermaria" },
          { label: "Coparticipação", value: quote.copay ? "Aceita" : "Não aceita" },
          { label: "Hospital ou laboratório", value: quote.hospital ?? "Sem preferência" },
          ...(quote.profession ? [{ label: "Profissão do titular", value: quote.profession }] : []),
        ]}
      />
      <div>
        <p className="mb-2 text-sm font-semibold text-text-primary">Pessoas</p>
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">#</th>
                <th className="px-3 py-2 font-medium">
                  {quote.planFor === "COMPANY" ? "Vínculo" : "Parentesco"}
                </th>
                <th className="px-3 py-2 font-medium">Nascimento</th>
                <th className="px-3 py-2 font-medium">Idade</th>
                <th className="px-3 py-2 font-medium">Faixa ANS</th>
              </tr>
            </thead>
            <tbody>
              {quote.lives.map((life) => {
                const age = life.birthDate ? healthAge(life.birthDate) : null
                return (
                  <tr key={life.order} className="border-t border-border">
                    <td className="px-3 py-2">{life.order}</td>
                    <td className="px-3 py-2">{HEALTH_RELATION_LABELS[life.relation]}</td>
                    <td className="px-3 py-2">
                      {life.birthDate ? formatDateOnly(life.birthDate) : "—"}
                    </td>
                    <td className="px-3 py-2">{age === null ? "—" : `${age} anos`}</td>
                    <td className="px-3 py-2">{age === null ? "—" : ansBand(age)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {hidden > 0 ? (
          <p className="mt-2 text-xs text-muted-foreground">
            Mais {hidden} pessoas sem detalhe: acima de 29 vidas, peça a lista à empresa.
          </p>
        ) : null}
      </div>
    </div>
  )
}

/** F24: cotação em PDF que o operador anexa para mandar ao cliente. */
function QuoteDocument({ proposal }: { proposal: CreditProposal }) {
  const attach = useAttachQuoteDocument()
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Troca a key do campo para limpá-lo depois do envio.
  const [inputKey, setInputKey] = useState(0)
  return (
    <div className="mt-4 space-y-2 border-t border-border pt-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-foreground">Cotação (PDF)</p>
        {proposal.quoteDocumentName ? (
          <a
            href={`/api/proposals/${proposal.id}/quote-document`}
            target="_blank"
            rel="noreferrer"
            className="text-sm font-medium text-primary hover:text-primary/80"
          >
            Ver cotação
          </a>
        ) : (
          <span className="text-xs text-muted-foreground">Nenhuma cotação anexada</span>
        )}
      </div>
      {proposal.quoteDocumentName ? (
        <p className="text-xs text-muted-foreground">
          {proposal.quoteDocumentName}
          {proposal.quoteDocumentAt
            ? `, enviada em ${formatDateTime(proposal.quoteDocumentAt)}`
            : ""}
        </p>
      ) : null}
      <Can scope="proposals:update">
        <input
          key={inputKey}
          type="file"
          accept="application/pdf"
          aria-label="Arquivo da cotação"
          onChange={(event) => {
            setError(null)
            setFile(event.target.files?.[0] ?? null)
          }}
          className="block w-full text-sm text-muted-foreground file:mr-2 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-foreground"
        />
        <Button
          variant="outline"
          size="sm"
          disabled={!file || attach.isPending}
          onClick={() =>
            void attach.mutate(
              { id: proposal.id, file: file as File },
              {
                onSuccess: () => {
                  setFile(null)
                  setInputKey((key) => key + 1)
                },
                onError: (err) => setError(err.message || "Falha ao enviar a cotação."),
              },
            )
          }
        >
          {attach.isPending
            ? "Enviando..."
            : proposal.quoteDocumentName
              ? "Trocar cotação"
              : "Anexar cotação"}
        </Button>
        {error ? <p className="text-xs text-destructive">{error}</p> : null}
      </Can>
    </div>
  )
}

/** F21: situação do termo de confidencialidade do operador atual. */
function operatorTermLabel(term: OperatorTermState): string {
  if (term.status === "ACCEPTED") {
    return `Confirmado${term.decidedAt ? ` em ${formatDateTime(term.decidedAt)}` : ""}`
  }
  if (term.status === "DECLINED") return "Recusado"
  return `Pendente desde ${formatDateTime(term.sentAt)}`
}

function confirmDescription(next: ProposalStatusEnum, health = false): string {
  if (health && next === "APPROVED") {
    return "Registra que a cotação foi enviada ao cliente. O parceiro e o cliente recebem o aviso, sem valor."
  }
  if (health && next === "CREDIT_RELEASED") {
    return "Registra que o plano está ativo e encerra a jornada. O parceiro e o cliente recebem o aviso."
  }
  switch (next) {
    case "REVIEW":
      return "A proposta passa para “Em análise”. O parceiro e o cliente recebem o aviso no WhatsApp."
    case "CONTRACT_SENT":
      return "Registra que o contrato foi enviado para assinatura. O parceiro e o cliente recebem o aviso."
    case "CREDIT_RELEASED":
      return "Registra que o crédito foi liberado e encerra a jornada. O parceiro e o cliente recebem o aviso."
    case "REJECTED":
      return "A proposta será recusada de vez, sem passar a outro banco, e o parceiro e o cliente serão avisados (sem o motivo). Para passar ao próximo banco, use “Banco recusou” na seção Bancos."
    case "CANCELLED":
      return "A proposta será cancelada e o parceiro e o cliente serão avisados. Essa ação não poderá ser revertida."
    default:
      return "A proposta seguirá para o próximo estágio do fluxo."
  }
}

/** F16: etapas que pedem um dado antes de registrar. */
function needsInput(
  next: ProposalStatusEnum | null,
  health = false,
): "amount" | "documents" | null {
  // F24: "Cotação enviada" não tem valor aprovado.
  if (next === "APPROVED" && !health) return "amount"
  if (next === "PENDING_INFO") return "documents"
  return null
}

export default function ProposalDetailPage({
  params,
}: {
  params: Promise<{ proposalId: string }>
}) {
  const { proposalId } = use(params)
  const router = useRouter()
  const { data: proposal, isLoading, error } = useProposal(proposalId)
  const updateStatus = useUpdateProposalStatus()
  const deleteProposal = useDeleteProposal()

  const [pendingTransition, setPendingTransition] = useState<ProposalStatusEnum | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [statusError, setStatusError] = useState<string | null>(null)

  if (isLoading) {
    return <Loading />
  }

  if (error || !proposal) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Proposta não encontrada"
          breadcrumb={<BackLink href="/proposals" label="Propostas" />}
        />
        <ErrorNote className="m-0">
          {error?.message ?? "Não foi possível carregar a proposta."}
        </ErrorNote>
      </div>
    )
  }

  const transitions = PROPOSAL_TRANSITIONS[proposal.status]

  const runTransition = async (next: ProposalStatusEnum) => {
    setStatusError(null)
    try {
      await updateStatus.mutateAsync({ id: proposal.id, status: next })
      // Fecha a confirmação depois de registrar (antes ficava aberta e travava a tela).
      setPendingTransition(null)
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : "Falha ao atualizar o status.")
      throw err
    }
  }

  const health = isHealthProposal(proposal)
  const inputKind = needsInput(pendingTransition, health)

  const handleDelete = async () => {
    await deleteProposal.mutateAsync(proposal.id)
    router.push("/proposals")
  }

  return (
    <div className="space-y-6">
      <PageHeader
        copyId={proposal.id}
        breadcrumb={<BackLink href="/proposals" label="Propostas" />}
        title={`Proposta ${proposalCode(proposal)}`}
        description={`Criada em ${formatDateTime(proposal.createdAt)}${
          proposal.externalKey ? ` · Chave no banco: ${proposal.externalKey}` : ""
        }`}
        actions={
          <StatusBadge tone={PROPOSAL_STATUS_TONES[proposal.status]}>
            {proposalStatusLabel(proposal.status, health)}
          </StatusBadge>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <Card.Header>
            <Card.Title>{health ? "Seguro Saúde" : "Valores"}</Card.Title>
          </Card.Header>
          <Card.Content>
            {health ? (
              <>
                <HealthQuoteSection proposal={proposal} />
                <QuoteDocument proposal={proposal} />
              </>
            ) : (
              <DetailList
                items={[
                  {
                    label: "Valor solicitado",
                    value: formatRequestedAmount(proposal.requestedAmount),
                  },
                  // F27: sem pré-análise, o limite só existe nas propostas antigas.
                  ...(proposal.preApprovedLimit
                    ? [
                        {
                          label: "Limite pré-aprovado",
                          value: formatCurrency(proposal.preApprovedLimit),
                        },
                      ]
                    : []),
                  // F16: valor que o banco aprovou e documentos pedidos.
                  ...(proposal.approvedAmount
                    ? [{ label: "Valor aprovado", value: formatCurrency(proposal.approvedAmount) }]
                    : []),
                  ...(proposal.status === "PENDING_INFO" && proposal.pendingDocuments
                    ? [{ label: "Documentos pendentes", value: proposal.pendingDocuments }]
                    : []),
                  { label: "Atualizada em", value: formatDateTime(proposal.updatedAt) },
                ]}
              />
            )}
            {health ? null : <VehicleSection proposal={proposal} />}
          </Card.Content>
        </Card>

        <Card>
          <Card.Header>
            <Card.Title>Envolvidos</Card.Title>
          </Card.Header>
          <Card.Content>
            <DetailList
              items={[
                { label: "Cliente", value: proposal.client.name },
                { label: "Documento", value: maskDocument(proposal.client.documentNumber ?? "") },
                { label: "Telefone", value: formatPhoneIntl(proposal.client.phone) },
                // F28: em PJ, quem responde pela empresa e assina a autorização.
                ...(proposal.client.personType === "CORPORATE" && proposal.responsibleName
                  ? [
                      { label: "Sócio ou administrador", value: proposal.responsibleName },
                      {
                        label: "CPF do sócio",
                        value: proposal.responsibleCpf
                          ? maskDocument(proposal.responsibleCpf)
                          : "—",
                      },
                      {
                        label: "Nascimento do sócio",
                        value: formatDateOnly(proposal.responsibleBirthDate),
                      },
                    ]
                  : []),
                // F17: a linha pedida; o produto é o do banco da vez.
                ...(proposalLineName(proposal)
                  ? [{ label: "Linha de produto", value: proposalLineName(proposal) as string }]
                  : []),
                { label: "Produto", value: proposal.product ? proposalProductName(proposal) : "—" },
                { label: "Fornecedor", value: proposalSupplierName(proposal) ?? "—" },
                { label: "Operador", value: proposalOperatorName(proposal) ?? "—" },
                ...(proposal.operatorTerm
                  ? [
                      {
                        label: "Termo do operador",
                        value: operatorTermLabel(proposal.operatorTerm),
                      },
                    ]
                  : []),
                { label: "Parceiro que indicou", value: proposalPartnerName(proposal) ?? "—" },
                { label: "Representante", value: proposalRepresentativeName(proposal) ?? "—" },
              ]}
            />
            {proposal.operatorTerm?.overdue ? (
              <Alert
                tone="warning"
                title="Operador sem confirmar o termo há mais de 24 h"
                className="mt-3"
              >
                Ele ainda não viu os dados do cliente. Fale com o operador ou troque o operador ou o
                banco.
              </Alert>
            ) : proposal.operatorTerm?.status === "DECLINED" ? (
              <Alert tone="warning" title="O operador recusou o termo" className="mt-3">
                Os dados do cliente continuam bloqueados para ele. Troque o operador ou o banco.
              </Alert>
            ) : null}
            <Can scope="proposals:update">
              <OperatorAssign
                proposalId={proposal.id}
                operatorId={proposal.operator?.id ?? null}
                // Sem banco, o aviso é o da seção Bancos.
                awaitingOperator={proposal.status === "AWAITING_OPERATOR" && !!proposal.supplier}
              />
            </Can>
          </Card.Content>
        </Card>
      </div>

      <ProposalBanks proposal={proposal} />

      <Card>
        <Card.Header>
          <div>
            <Card.Title>Fluxo da proposta</Card.Title>
            <Card.Description>
              Registre as etapas da análise. O parceiro e o cliente recebem um aviso no WhatsApp a
              cada etapa, sem o nome do banco.
            </Card.Description>
          </div>
        </Card.Header>
        <Card.Content>
          {transitions.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {transitions.map((next) => (
                <Can key={next} scope={proposalTransitionScope(next)}>
                  <Button
                    variant={
                      next === "APPROVED"
                        ? "default"
                        : next === "REJECTED"
                          ? "destructive"
                          : "outline"
                    }
                    onClick={() => setPendingTransition(next)}
                    disabled={updateStatus.isPending}
                  >
                    {proposalTransitionLabel(next, health)}
                  </Button>
                </Can>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Esta proposta está em um estado final e não admite novas transições.
            </p>
          )}

          {statusError ? <p className="mt-3 text-sm text-destructive">{statusError}</p> : null}
        </Card.Content>
      </Card>

      <ProposalEvidenceCard proposalId={proposal.id} />

      <ProposalTimeline events={proposal.events ?? []} />

      {/* P12: exclusão na Zona de perigo, como nas outras telas, e não ao lado do status. */}
      <Can scope="proposals:delete">
        <Card>
          <Card.Header>
            <Card.Title className="text-destructive">Zona de perigo</Card.Title>
          </Card.Header>
          <Card.Content>
            <p className="mb-4 text-sm text-muted-foreground">
              Excluir apaga a proposta e o histórico dela. Para encerrar a proposta e manter o
              registro, prefira cancelá-la no fluxo acima.
            </p>
            <Button
              variant="destructive"
              className="self-start"
              onClick={() => setConfirmDelete(true)}
            >
              <TrashIcon />
              Excluir proposta
            </Button>
          </Card.Content>
        </Card>
      </Can>

      <StageInputDialog
        kind="amount"
        open={inputKind === "amount"}
        title="Aprovar proposta"
        description="Informe o valor aprovado pelo banco. O parceiro e o cliente recebem o aviso de aprovação."
        confirmLabel="Aprovar proposta"
        defaultAmount={Number(proposal.requestedAmount) || undefined}
        onConfirm={async (approvedAmount) => {
          await updateStatus.mutateAsync({ id: proposal.id, status: "APPROVED", approvedAmount })
          setPendingTransition(null)
        }}
        onOpenChange={(open) => (open ? undefined : setPendingTransition(null))}
      />
      <StageInputDialog
        kind="documents"
        open={inputKind === "documents"}
        title="Documentos pendentes"
        description="Liste os documentos que faltam. A proposta fica em “Documentos pendentes” até voltar para análise."
        confirmLabel="Registrar documentos"
        onConfirm={async (documents) => {
          await updateStatus.mutateAsync({ id: proposal.id, status: "PENDING_INFO", documents })
          setPendingTransition(null)
        }}
        onOpenChange={(open) => (open ? undefined : setPendingTransition(null))}
      />

      <ConfirmDialog
        open={pendingTransition !== null && inputKind === null}
        title={
          pendingTransition ? `Confirmar: ${proposalStatusLabel(pendingTransition, health)}` : ""
        }
        description={pendingTransition ? confirmDescription(pendingTransition, health) : ""}
        confirmLabel={
          pendingTransition === "APPROVED"
            ? health
              ? "Registrar cotação enviada"
              : "Aprovar proposta"
            : pendingTransition === "REJECTED"
              ? "Recusar proposta"
              : pendingTransition === "CANCELLED"
                ? "Cancelar proposta"
                : "Confirmar"
        }
        destructive={pendingTransition === "REJECTED" || pendingTransition === "CANCELLED"}
        loading={updateStatus.isPending}
        onConfirm={() => pendingTransition && runTransition(pendingTransition)}
        onOpenChange={() => setPendingTransition(null)}
      />

      <ConfirmDialog
        open={confirmDelete}
        title="Excluir proposta"
        description="A proposta será removida definitivamente. Essa ação não pode ser desfeita."
        confirmLabel="Excluir definitivamente"
        destructive
        loading={deleteProposal.isPending}
        onConfirm={handleDelete}
        onOpenChange={setConfirmDelete}
      />
    </div>
  )
}

function ProposalTimeline({ events }: { events: ProposalEvent[] }) {
  if (events.length === 0) {
    return null
  }

  return (
    <Card>
      <Card.Header>
        <Card.Title>Jornada da proposta</Card.Title>
        <Card.Description>
          Eventos registrados ao longo do fluxo, do registro pelo parceiro até a decisão final.
        </Card.Description>
      </Card.Header>
      <Card.Content>
        <ol className="relative space-y-5 border-s border-border ps-6">
          {events.map((event) => {
            const summary = proposalEventSummary(event)
            return (
              <li key={event.id} className="relative">
                <span
                  className="absolute -start-[27px] top-1 size-2.5 rounded-full bg-border"
                  aria-hidden="true"
                />
                <p className="text-sm font-medium leading-tight">
                  {proposalEventLabel(event.type)}
                </p>
                {summary ? <p className="mt-0.5 text-xs text-muted-foreground">{summary}</p> : null}
                <p className="mt-0.5 text-xs text-muted-foreground/70">
                  {formatDateTime(event.createdAt)}
                </p>
              </li>
            )
          })}
        </ol>
      </Card.Content>
    </Card>
  )
}

function OperatorAssign({
  proposalId,
  operatorId,
  awaitingOperator,
}: {
  proposalId: string
  operatorId: string | null
  awaitingOperator: boolean
}) {
  const { data: operators } = useOperators(true)
  const updateOperator = useUpdateProposalOperator()
  const [assignError, setAssignError] = useState<string | null>(null)

  const handleChange = async (value: string) => {
    setAssignError(null)
    try {
      await updateOperator.mutateAsync({ id: proposalId, operator_id: value || null })
    } catch (err) {
      setAssignError(err instanceof Error ? err.message : "Falha ao atualizar o operador.")
    }
  }

  return (
    <div className="mt-4 space-y-2 border-t border-border pt-4">
      <Label htmlFor="proposal-operator">Operador responsável</Label>
      {awaitingOperator && !operatorId ? (
        <Alert tone="warning" title="Proposta sem operador">
          Nenhum operador do banco atende o DDD do cliente e o banco não tem operador padrão.
          Escolha um operador abaixo.
        </Alert>
      ) : null}
      <NativeSelect
        id="proposal-operator"
        value={operatorId ?? ""}
        onChange={(e) => void handleChange(e.target.value)}
        disabled={updateOperator.isPending}
      >
        <option value="">Sem operador</option>
        {operators?.map((operator) => (
          <option key={operator.id} value={operator.id}>
            {operator.fullName} ({operator.code})
          </option>
        ))}
      </NativeSelect>
      {updateOperator.isPending ? (
        <p className="text-xs text-muted-foreground">Salvando...</p>
      ) : null}
      {assignError ? <p className="text-xs text-destructive">{assignError}</p> : null}
    </div>
  )
}
