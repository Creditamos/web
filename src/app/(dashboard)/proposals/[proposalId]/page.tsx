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
import { NativeSelect } from "@/components/select-native"
import { StatusBadge } from "@/components/status-badge"
import { useOperators } from "@/features/operators"
import {
  PROPOSAL_STATUS_LABELS,
  PROPOSAL_STATUS_TONES,
  PROPOSAL_TRANSITION_LABELS,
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
  proposalSupplierName,
  proposalTransitionScope,
  useDeleteProposal,
  useProposal,
  useUpdateProposalOperator,
  useUpdateProposalStatus,
} from "@/features/proposals"
import {
  formatCurrency,
  formatDateOnly,
  formatDateTime,
  formatPhoneIntl,
  maskDocument,
} from "@/lib/format"
import { Can } from "@/lib/scopes"

function confirmDescription(next: ProposalStatusEnum): string {
  switch (next) {
    case "APPROVED":
      return "A proposta será aprovada e o limite liberado ficará disponível."
    case "REJECTED":
      return "A proposta será rejeitada. Essa ação não poderá ser revertida."
    case "CANCELLED":
      return "A proposta será cancelada. Essa ação não poderá ser revertida."
    default:
      return "A proposta seguirá para o próximo estágio do fluxo."
  }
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
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : "Falha ao atualizar o status.")
    }
  }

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
            {PROPOSAL_STATUS_LABELS[proposal.status]}
          </StatusBadge>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <Card.Header>
            <Card.Title>Valores</Card.Title>
          </Card.Header>
          <Card.Content>
            <DetailList
              items={[
                { label: "Valor solicitado", value: formatCurrency(proposal.requestedAmount) },
                // F27: sem pré-análise, o limite só existe nas propostas antigas.
                ...(proposal.preApprovedLimit
                  ? [
                      {
                        label: "Limite pré-aprovado",
                        value: formatCurrency(proposal.preApprovedLimit),
                      },
                    ]
                  : []),
                { label: "Atualizada em", value: formatDateTime(proposal.updatedAt) },
              ]}
            />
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
                { label: "Parceiro que indicou", value: proposalPartnerName(proposal) ?? "—" },
                { label: "Representante", value: proposalRepresentativeName(proposal) ?? "—" },
              ]}
            />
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
              Aprove, rejeite ou avance o status da proposta seguindo o fluxo da operação.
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
                    {PROPOSAL_TRANSITION_LABELS[next] ?? next}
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

      {proposal.acceptedAt ? (
        <Card>
          <Card.Header>
            <div>
              <Card.Title>Aceite do cliente</Card.Title>
              <Card.Description>
                Autorização e assinatura feitas pelo cliente na página de aceite.
              </Card.Description>
            </div>
          </Card.Header>
          <Card.Content className="flex flex-col gap-4">
            <DetailList
              items={[{ label: "Aceito em", value: formatDateTime(proposal.acceptedAt) }]}
            />
            {proposal.acceptanceSignatureKey ? (
              <div className="flex h-40 max-w-md items-center justify-center rounded-lg border border-border bg-muted/40 p-3">
                <img
                  alt={`Assinatura de ${proposal.client.name}`}
                  className="max-h-full max-w-full object-contain"
                  src={`/api/proposals/${proposal.id}/acceptance-signature`}
                />
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Aceite registrado antes da assinatura eletrônica.
              </p>
            )}
          </Card.Content>
        </Card>
      ) : null}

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

      <ConfirmDialog
        open={pendingTransition !== null}
        title={pendingTransition ? `Confirmar: ${PROPOSAL_STATUS_LABELS[pendingTransition]}` : ""}
        description={pendingTransition ? confirmDescription(pendingTransition) : ""}
        confirmLabel={
          pendingTransition === "APPROVED"
            ? "Aprovar proposta"
            : pendingTransition === "REJECTED"
              ? "Rejeitar proposta"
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
