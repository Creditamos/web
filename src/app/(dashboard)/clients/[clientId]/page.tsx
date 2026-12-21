"use client"

import { CircleAlertIcon, FileIcon, Trash2Icon } from "lucide-react"
import { useRouter } from "next/navigation"
import { use, useState } from "react"
import { BackLink } from "@/components/back-link"
import { Button } from "@/components/button"
import { Card } from "@/components/Card"
import { ClientForm, type ClientFormInitialValues } from "@/components/client-form"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { DataTable, type DataTableColumn } from "@/components/data-table"
import { DetailList } from "@/components/detail-list"
import { EmptyState } from "@/components/empty-state"
import { ErrorNote } from "@/components/error-note"
import { Loading } from "@/components/loading"
import { PageHeader } from "@/components/page-header"
import { PageTabs } from "@/components/page-tabs"
import { StatusBadge } from "@/components/status-badge"
import { Tag } from "@/components/tag"
import {
  CLIENT_PENDING_LABELS,
  CLIENT_PENDING_TAB,
  type Client,
  useClient,
  useSaveClientDocuments,
  useUpdateClient,
} from "@/features/clients"
import {
  type CreditProposal,
  isHealthProposal,
  PROPOSAL_STATUS_TONES,
  proposalCode,
  proposalPartnerName,
  proposalProductName,
  proposalRepresentativeName,
  proposalStatusLabel,
  useClientProposals,
} from "@/features/proposals"
import { useUrlFilter } from "@/hooks/use-url-filter.hook"
import {
  formatDate,
  formatDateOnly,
  formatDateTime,
  formatPhoneIntl,
  formatRequestedAmount,
  maskDocument,
} from "@/lib/format"
import { Can } from "@/lib/scopes"

type ClientTab = "overview" | "organization" | "proposals" | "network" | "documents"

/**
 * F38 (PROD-06): a aba fica no endereço (`?aba=organizacao`), para um link
 * abrir direto nela e voltar ou recarregar manter a aba.
 */
const TAB_PARAM: Record<ClientTab, string> = {
  overview: "",
  organization: "organizacao",
  network: "rede",
  proposals: "propostas",
  documents: "documentos",
}
const TAB_BY_PARAM: Record<string, ClientTab> = Object.fromEntries(
  Object.entries(TAB_PARAM).map(([tab, param]) => [param, tab as ClientTab]),
)

import { ClientNetworkTab } from "./client-network-tab"
import { ClientProductLinesCard } from "./client-product-lines-card"

function toFormValues(client: Client): ClientFormInitialValues {
  return {
    id: client.id,
    person_type: client.personType as ClientFormInitialValues["person_type"],
    document_number: client.documentNumber,
    name: client.name,
    phone: client.phone,
    email: client.email,
    class_id: client.class?.id,
    subclass_id: client.subclass?.id,
    group_id: client.group?.id,
    subgroup_id: client.subgroup?.id,
    headquarters_id: client.headquarters,
    master_agent_id: client.masterAgent,
    headquarters_ref: client.headquartersRef,
    master_agent_ref: client.masterAgentRef,
    bank_code: client.bankCode,
    agency: client.agency,
    account: client.account,
    account_digit: client.accountDigit,
    account_type: client.accountType,
  }
}

const proposalColumns: DataTableColumn<CreditProposal>[] = [
  {
    key: "externalKey",
    header: "Proposta",
    sortValue: (p) => p.externalKey ?? p.id,
    cell: (p) => <span className="text-text-primary">{proposalCode(p)}</span>,
  },
  {
    key: "product",
    header: "Produto",
    sortValue: (p) => proposalProductName(p),
    cell: (p) => <span className="text-sm">{proposalProductName(p)}</span>,
  },
  {
    key: "partner",
    header: "Parceiro",
    sortValue: (p) => proposalPartnerName(p) ?? "",
    cell: (p) => <span className="text-sm">{proposalPartnerName(p) ?? "—"}</span>,
  },
  {
    key: "representative",
    header: "Representante",
    sortValue: (p) => proposalRepresentativeName(p) ?? "",
    cell: (p) => <span className="text-sm">{proposalRepresentativeName(p) ?? "—"}</span>,
  },
  {
    key: "amount",
    header: "Valor",
    align: "right",
    sortValue: (p) => Number(p.requestedAmount),
    cell: (p) => (
      <span className="font-medium tabular-nums text-foreground">
        {isHealthProposal(p) ? "Seguro Saúde" : formatRequestedAmount(p.requestedAmount)}
      </span>
    ),
  },
  {
    key: "status",
    header: "Status",
    sortValue: (p) => p.status,
    cell: (p) => (
      <StatusBadge tone={PROPOSAL_STATUS_TONES[p.status]}>
        {proposalStatusLabel(p.status, isHealthProposal(p))}
      </StatusBadge>
    ),
  },
  {
    key: "createdAt",
    header: "Criada em",
    sortValue: (p) => p.createdAt,
    cell: (p) => <span className="text-sm">{formatDateTime(p.createdAt)}</span>,
  },
]

export default function ClientDetailPage({ params }: { params: Promise<{ clientId: string }> }) {
  const { clientId } = use(params)
  const router = useRouter()
  const { data: client, isLoading, error } = useClient(clientId)
  const { data: proposals } = useClientProposals(clientId)
  const updateClient = useUpdateClient()
  const saveDocuments = useSaveClientDocuments()

  const [tabParam, setTabParam] = useUrlFilter("aba")
  const requestedTab: ClientTab = TAB_BY_PARAM[tabParam] ?? "overview"
  const setActiveTab = (tab: ClientTab) => setTabParam(TAB_PARAM[tab])
  const [confirmDeactivate, setConfirmDeactivate] = useState(false)

  if (isLoading) {
    return <Loading />
  }

  if (error || !client) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Cliente não encontrado"
          breadcrumb={<BackLink href="/clients" label="Clientes" />}
        />
        <ErrorNote className="m-0">
          {error?.message ?? "Não foi possível carregar os dados do cliente."}
        </ErrorNote>
      </div>
    )
  }

  const isCorporate = client.personType === "CORPORATE"
  const isRepresentative =
    client.class?.code === "2" ||
    client.subclass?.code === "1.10" ||
    client.subclass?.code === "1.11"
  const hasNetwork = isCorporate || isRepresentative || Boolean(client.hasDependents)
  // Mesma regra do bot: classe 2 (Parceiro) ou subclasse 1.11 (Parceiro Master).
  const isPartner = client.class?.code === "2" || client.subclass?.code === "1.11"

  const displayTabs = [
    { id: "overview" as ClientTab, label: "Visão geral" },
    { id: "organization" as ClientTab, label: "Organização" },
    ...(hasNetwork ? [{ id: "network" as ClientTab, label: "Rede / Parceiros" }] : []),
    { id: "proposals" as ClientTab, label: "Propostas" },
    // P22: a aba existia mas não era listada, então não havia como enviar os documentos.
    { id: "documents" as ClientTab, label: "Documentos" },
  ]
  // Endereço com aba que este cliente não tem (ex.: rede) abre a Visão geral.
  const activeTab: ClientTab = displayTabs.some(({ id }) => id === requestedTab)
    ? requestedTab
    : "overview"

  return (
    <div className="space-y-6">
      <PageHeader
        copyId={client.id}
        breadcrumb={<BackLink href="/clients" label="Clientes" />}
        title={client.name}
        description={`${client.code} · ${maskDocument(client.documentNumber)}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {client.isComplete ? null : <Tag tone="alert">Cadastro incompleto</Tag>}
            <StatusBadge tone={client.isActive ? "success" : "muted"}>
              {client.isActive ? "Ativo" : "Inativo"}
            </StatusBadge>
          </div>
        }
      />

      {/* Mesmas abas das outras telas: não quebram linha e rolam de lado no celular. */}
      <PageTabs
        aria-label="Seções do cliente"
        items={displayTabs.map(({ id, label }) => ({ value: id, label }))}
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as ClientTab)}
      />

      {activeTab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-3">
          {client.isComplete ? null : <PendingItemsCard client={client} onGoTo={setActiveTab} />}

          <Card className="lg:col-span-2">
            <Card.Header>
              <Card.Title>Identificação</Card.Title>
            </Card.Header>
            <Card.Content>
              <DetailList
                items={[
                  { label: "Código", value: client.code },
                  { label: "Nome", value: client.name },
                  { label: "Documento", value: maskDocument(client.documentNumber) },
                  { label: "Telefone", value: formatPhoneIntl(client.phone) },
                  { label: "E-mail", value: client.email ?? "—" },
                  ...(client.birthDate
                    ? [{ label: "Data de nascimento", value: formatDateOnly(client.birthDate) }]
                    : []),
                  { label: "Criado em", value: formatDate(client.createdAt) },
                ]}
              />
            </Card.Content>
          </Card>

          <Card>
            <Card.Header>
              <Card.Title>Classificação</Card.Title>
            </Card.Header>
            <Card.Content>
              <DetailList
                items={[
                  {
                    label: "Tipo",
                    value: isCorporate
                      ? client.headquarters
                        ? "Pessoa Jurídica (Filial)"
                        : "Pessoa Jurídica (Matriz)"
                      : "Pessoa Física (Vendedor)",
                  },
                  {
                    label: "Classe",
                    value: client.class ? `${client.class.code} · ${client.class.name}` : "—",
                  },
                  {
                    label: "Subclasse",
                    value: client.subclass
                      ? `${client.subclass.code} · ${client.subclass.name}`
                      : "—",
                  },
                  {
                    label: "Grupo",
                    value: client.group ? `${client.group.code} · ${client.group.name}` : "—",
                  },
                  {
                    label: "Subgrupo",
                    value: client.subgroup
                      ? `${client.subgroup.code} · ${client.subgroup.name}`
                      : "—",
                  },
                ]}
              />
            </Card.Content>
          </Card>

          {/* F23: parceiros escolhem aqui os produtos que podem indicar pelo WhatsApp. */}
          {isPartner ? <ClientProductLinesCard clientId={client.id} /> : null}

          {/* P12: mesma Zona de perigo das outras telas; antes "Desativar" ficava no cabeçalho e agia sem confirmação. */}
          <Can scope="clients:update">
            <Card className="lg:col-span-3">
              <Card.Header>
                <Card.Title className="text-destructive">Zona de perigo</Card.Title>
              </Card.Header>
              <Card.Content>
                {client.isActive ? (
                  <>
                    <p className="mb-4 text-sm text-muted-foreground">
                      Desativar o cliente o tira das buscas e impede novas propostas para ele. O
                      cadastro e o histórico continuam guardados.
                    </p>
                    <Button
                      variant="destructive"
                      className="self-start"
                      disabled={updateClient.isPending}
                      onClick={() => setConfirmDeactivate(true)}
                    >
                      <Trash2Icon />
                      Desativar cliente
                    </Button>
                  </>
                ) : (
                  <>
                    <p className="mb-4 text-sm text-muted-foreground">
                      Reativar o cliente o devolve às buscas e permite novas propostas.
                    </p>
                    <Button
                      disabled={updateClient.isPending}
                      onClick={() =>
                        void updateClient.mutateAsync({ id: client.id, input: { is_active: true } })
                      }
                    >
                      Reativar cliente
                    </Button>
                  </>
                )}
              </Card.Content>
            </Card>
          </Can>
        </div>
      )}

      <ConfirmDialog
        open={confirmDeactivate}
        onOpenChange={setConfirmDeactivate}
        title="Desativar cliente?"
        description={`“${client.name}” deixará de aparecer nas buscas e não poderá receber novas propostas.`}
        confirmLabel="Desativar"
        destructive
        loading={updateClient.isPending}
        onConfirm={async () => {
          await updateClient.mutateAsync({ id: client.id, input: { is_active: false } })
          setConfirmDeactivate(false)
        }}
      />

      {activeTab === "organization" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card>
            <Card.Header>
              <Card.Title>Contexto</Card.Title>
            </Card.Header>
            <Card.Content>
              {(() => {
                const hqClient = client.headquartersRef
                const agentClient = client.masterAgentRef
                return (
                  <DetailList
                    items={[
                      {
                        label: isCorporate ? "Matriz" : "Empresa / Filial",
                        value: hqClient
                          ? `${hqClient.code} · ${hqClient.name}`
                          : (client.headquarters ?? "—"),
                      },
                      {
                        label: "Representante / Master agent",
                        value: agentClient
                          ? `${agentClient.code} · ${agentClient.name}`
                          : (client.masterAgent ?? "—"),
                      },
                      ...(isCorporate
                        ? [
                            { label: "Banco", value: client.bankCode ?? "—" },
                            { label: "Agência", value: client.agency ?? "—" },
                            {
                              label: "Conta",
                              value: client.account
                                ? `${client.account}-${client.accountDigit ?? ""}`
                                : "—",
                            },
                            { label: "Tipo de conta", value: client.accountType ?? "—" },
                          ]
                        : []),
                    ]}
                  />
                )
              })()}
            </Card.Content>
          </Card>

          {/* F36: perfil só de leitura vê os dados ao lado, sem o formulário. */}
          <Can scope="clients:update">
            <Card className="lg:col-span-2">
              <Card.Header>
                <div>
                  <Card.Title>Editar cadastro</Card.Title>
                  <Card.Description>Alterar dados cadastrais do cliente.</Card.Description>
                </div>
              </Card.Header>
              <Card.Content>
                <ClientForm
                  initialValues={toFormValues(client)}
                  readOnlyFields={["person_type"]}
                  submitLabel="Salvar alterações"
                  submitting={updateClient.isPending}
                  error={updateClient.isError ? updateClient.error.message : null}
                  onSubmit={async (values) => {
                    await updateClient.mutateAsync({ id: client.id, input: values })
                  }}
                />
              </Card.Content>
            </Card>
          </Can>
        </div>
      )}

      {activeTab === "network" && hasNetwork && (
        <div className="space-y-6">
          <ClientNetworkTab clientId={client.id} />
        </div>
      )}

      {activeTab === "proposals" && (
        <Card className="py-0">
          {proposals && proposals.length > 0 ? (
            <DataTable
              columns={proposalColumns}
              rows={proposals}
              getRowId={(proposal) => proposal.id}
              onRowClick={(proposal) => router.push(`/proposals/${proposal.id}`)}
              onEdit={(proposal) => router.push(`/proposals/${proposal.id}`)}
            />
          ) : (
            <EmptyState
              icon={<FileIcon className="size-5" />}
              title="Nenhuma proposta para este cliente"
              description="Quando houver propostas, elas aparecerão aqui."
            />
          )}
        </Card>
      )}

      {activeTab === "documents" && (
        <Card>
          <Card.Header>
            <Card.Title>Documentos (KYC)</Card.Title>
            <Card.Description>
              Envie a foto da frente e do verso do documento do cliente.
            </Card.Description>
          </Card.Header>
          <Card.Content>
            <div className="grid gap-6 sm:grid-cols-2">
              <DocumentSlot
                label="Frente do documento"
                sourceUrl={client.frontDocumentUrl}
                uploadKey="front"
                upload={saveDocuments}
                clientId={clientId}
              />
              <DocumentSlot
                label="Verso do documento"
                sourceUrl={client.backDocumentUrl}
                uploadKey="back"
                upload={saveDocuments}
                clientId={clientId}
              />
            </div>
            {saveDocuments.isError ? (
              <p className="mt-4 text-sm text-destructive">{saveDocuments.error.message}</p>
            ) : null}
          </Card.Content>
        </Card>
      )}
    </div>
  )
}

/** P22: lista o que falta no cadastro e leva direto à aba onde cada item se resolve. */
function PendingItemsCard({
  client,
  onGoTo,
}: {
  client: Client
  onGoTo: (tab: ClientTab) => void
}) {
  const missingData = client.pendingItems.filter(
    (item) => CLIENT_PENDING_TAB[item] === "organization",
  )
  const missingDocs = client.pendingItems.filter((item) => CLIENT_PENDING_TAB[item] === "documents")

  return (
    <Card className="border-status-awaiting-fg/30 bg-status-awaiting-bg/40 lg:col-span-3">
      <Card.Header>
        <div className="flex items-start gap-3">
          <CircleAlertIcon className="mt-0.5 size-5 shrink-0 text-status-awaiting-fg" />
          <div>
            <Card.Title>Cadastro incompleto</Card.Title>
            <Card.Description>
              {client.pendingItems.length === 1
                ? "Falta 1 item para completar o cadastro."
                : `Faltam ${client.pendingItems.length} itens para completar o cadastro.`}
            </Card.Description>
          </div>
        </div>
      </Card.Header>
      <Card.Content className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:gap-x-8">
        {missingData.length > 0 ? (
          <PendingGroup
            title="Dados cadastrais"
            items={missingData.map((item) => CLIENT_PENDING_LABELS[item])}
            actionLabel="Completar dados"
            scope="clients:update"
            onAction={() => onGoTo("organization")}
          />
        ) : null}
        {missingDocs.length > 0 ? (
          <PendingGroup
            title="Documentos"
            items={missingDocs.map((item) => CLIENT_PENDING_LABELS[item])}
            actionLabel="Enviar documentos"
            scope="clients:update"
            onAction={() => onGoTo("documents")}
          />
        ) : null}
      </Card.Content>
    </Card>
  )
}

function PendingGroup({
  title,
  items,
  actionLabel,
  scope,
  onAction,
}: {
  title: string
  items: string[]
  actionLabel: string
  scope: "clients:update"
  onAction: () => void
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{title}</p>
      <ul className="flex flex-wrap gap-1.5">
        {items.map((label) => (
          <li key={label}>
            <Tag tone="alert">{label}</Tag>
          </li>
        ))}
      </ul>
      <Can scope={scope}>
        <Button variant="outline" size="sm" className="self-start" onClick={onAction}>
          {actionLabel}
        </Button>
      </Can>
    </div>
  )
}

function DocumentSlot({
  label,
  sourceUrl,
  uploadKey,
  upload,
  clientId,
}: {
  label: string
  sourceUrl: string | null
  uploadKey: "front" | "back"
  upload: ReturnType<typeof useSaveClientDocuments>
  clientId: string
}) {
  const [file, setFile] = useState<File | null>(null)
  const [progress, setProgress] = useState(0)

  return (
    <div className="space-y-3 rounded-lg border border-border p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {sourceUrl ? (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="text-sm font-medium text-primary hover:text-primary/80"
          >
            Ver arquivo atual
          </a>
        ) : (
          <span className="text-xs text-muted-foreground">Nenhum arquivo enviado</span>
        )}
      </div>

      {/* F36: enviar documento é alteração do cadastro. */}
      <Can scope="clients:update">
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          className="block w-full text-sm text-muted-foreground file:mr-2 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-foreground"
        />

        <Button
          variant="outline"
          size="sm"
          disabled={!file || upload.isPending}
          onClick={() =>
            void upload.mutate(
              { clientId, [uploadKey]: file as File, onUploadProgress: setProgress },
              {
                onSuccess: () => {
                  setProgress(0)
                  setFile(null)
                },
                onError: () => setProgress(0),
              },
            )
          }
        >
          {upload.isPending ? `Enviando... ${progress}%` : `Enviar ${label}`}
        </Button>
      </Can>
    </div>
  )
}
