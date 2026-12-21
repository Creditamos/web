"use client"

import { ArrowRightIcon, FileTextIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { type JSX, useCallback, useState } from "react"
import { DataTable, type DataTableColumn } from "@/components/data-table"
import { EmptyState } from "@/components/empty-state"
import { PageTabs } from "@/components/page-tabs"
import { StatCard } from "@/components/stat-card"
import { StatusBadge } from "@/components/status-badge"
import { TablePanel } from "@/components/table-panel"
import { TableSkeleton } from "@/components/table-skeleton"
import { Toast } from "@/components/toast"
import { WhatsappConnectDialog } from "@/components/whatsapp-connect-dialog"
import { WhatsappManageDialog } from "@/components/whatsapp-manage-dialog"
import { WhatsappStatusBar } from "@/components/whatsapp-status-bar"
import {
  type CreditProposal,
  isHealthProposal,
  PROPOSAL_STATUS_TONES,
  type ProposalStatusEnum,
  proposalCode,
  proposalOperatorName,
  proposalStatusLabel,
  useDashboardSummary,
  useRecentProposals,
} from "@/features/proposals"
import { formatCurrency, formatDateTime, formatRequestedAmount } from "@/lib/format"
import { useHasScope } from "@/lib/scopes"

const RECENT_LIMIT = 6

// Figma: abas de "Propostas recentes". Estados de cada aba pela doc 10 (Painel), decidido no P19.
// Recusadas e canceladas só aparecem em "Todas".
const RECENT_TABS: Array<{ value: string; label: string; statuses?: ProposalStatusEnum[] }> = [
  { value: "all", label: "Todas" },
  { value: "awaiting", label: "Aguardando aceite", statuses: ["AWAITING_ACCEPTANCE"] },
  {
    value: "review",
    label: "Em análise",
    statuses: ["PENDING", "REVIEW", "SUBMITTED", "AWAITING_OPERATOR"],
  },
  // P56: mesmo nome do status e do card (antes "Pendentes" × status "Pendente").
  { value: "pending", label: "Documentos pendentes", statuses: ["PENDING_INFO"] },
  {
    value: "approved",
    label: "Aprovadas",
    statuses: ["APPROVED", "CONTRACT_SENT", "CREDIT_RELEASED"],
  },
]

const recentProposalColumns: DataTableColumn<CreditProposal>[] = [
  {
    key: "code",
    header: "Proposta",
    cell: (p) => <span className="text-text-primary">{proposalCode(p)}</span>,
  },
  {
    key: "client",
    header: "Cliente",
    mobile: "title",
    cell: (p) => <span className="font-semibold text-text-primary">{p.client.name}</span>,
  },
  {
    key: "product",
    header: "Produto",
    className: "max-w-[230px]",
    cell: (p) => {
      if (!p.product) return <span className="text-text-placeholder">Não informado</span>
      const operator = proposalOperatorName(p)
      return (
        <span className="block truncate text-text-secondary">
          {p.product.name}
          {operator ? ` · ${operator}` : ""}
        </span>
      )
    },
  },
  {
    key: "amount",
    header: "Valor",
    cell: (p) => (
      <span className="font-semibold whitespace-nowrap text-text-primary tabular-nums">
        {isHealthProposal(p) ? "Seguro Saúde" : formatRequestedAmount(p.requestedAmount)}
      </span>
    ),
  },
  {
    key: "createdAt",
    header: "Criada em",
    cell: (p) => (
      <span className="whitespace-nowrap text-text-secondary">{formatDateTime(p.createdAt)}</span>
    ),
  },
  {
    key: "status",
    header: "Status",
    cell: (p) => (
      <StatusBadge tone={PROPOSAL_STATUS_TONES[p.status]}>
        {proposalStatusLabel(p.status, isHealthProposal(p))}
      </StatusBadge>
    ),
  },
]

function plural(count: number, singular: string, pluralForm: string): string {
  return `${count} ${count === 1 ? singular : pluralForm}`
}

export default function DashboardPage(): JSX.Element {
  const router = useRouter()
  const has = useHasScope()
  const canManageWhatsapp = has("whatsapp:manage")
  const canReadProposals = has("proposals:read")
  const [tab, setTab] = useState("all")
  const tabStatus = RECENT_TABS.find((item) => item.value === tab)?.statuses?.join(",")
  // P18: totais calculados no banco e só as 6 propostas recentes, em vez das listas inteiras.
  const { data: summary, isLoading: summaryLoading } = useDashboardSummary()
  const { data: recent, isLoading: proposalsLoading } = useRecentProposals(
    RECENT_LIMIT,
    tabStatus,
    canReadProposals,
  )
  const [connectOpen, setConnectOpen] = useState(false)
  const [manageOpen, setManageOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const showConnectedToast = useCallback(() => setToastMessage("WhatsApp conectado"), [])
  const showDisconnectedToast = useCallback(() => setToastMessage("WhatsApp desconectado"), [])
  const hideToast = useCallback(() => setToastMessage(null), [])

  const recentProposals = recent ?? []

  return (
    <div className="flex flex-col">
      <h1 className="text-2xl leading-[30px] font-bold tracking-[-0.11px] text-text-primary sm:text-[28px] sm:leading-[35px]">
        Painel
      </h1>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-7 xl:grid-cols-4">
        <StatCard
          label="Propostas"
          value={summaryLoading ? "—" : (summary?.proposals ?? 0)}
          hint="Enviadas na operação"
          trend
        />
        <StatCard
          label="Clientes ativos"
          value={summaryLoading ? "—" : (summary?.activeClients ?? 0)}
          hint={`de ${summary?.totalClients ?? 0} na carteira`}
          trend
        />
        <StatCard
          label="Limite aprovado"
          value={summaryLoading ? "—" : formatCurrency(summary?.approvedLimit ?? 0)}
          hint={plural(summary?.approvedCount ?? 0, "proposta aprovada", "propostas aprovadas")}
          trend
        />
        <StatCard
          label="Aguardando dados"
          value={summaryLoading ? "—" : (summary?.pending ?? 0)}
          hint="Status “Documentos pendentes”"
        />
      </div>

      <WhatsappStatusBar
        className="mt-10"
        onConnect={canManageWhatsapp ? () => setConnectOpen(true) : undefined}
        onManage={canManageWhatsapp ? () => setManageOpen(true) : undefined}
      />

      {canReadProposals ? (
        <TablePanel className="mt-10 pt-[29px] sm:pt-[29px]">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base leading-5 font-semibold text-text-primary">
              Propostas recentes
            </h2>
            <Link
              href="/proposals"
              className="inline-flex items-center gap-1 text-sm font-medium text-brand-primary hover:underline"
            >
              Ver todas
              <ArrowRightIcon className="size-3.5" />
            </Link>
          </div>
          <PageTabs
            variant="inline"
            aria-label="Filtrar propostas recentes"
            className="mt-[3px] mb-0.5"
            items={RECENT_TABS.map(({ value, label }) => ({ value, label }))}
            value={tab}
            onValueChange={setTab}
          />

          {proposalsLoading ? (
            <TableSkeleton rows={RECENT_LIMIT} />
          ) : recentProposals.length === 0 ? (
            <EmptyState
              icon={<FileTextIcon className="size-5" />}
              title="Nenhuma proposta encontrada"
              description="As propostas enviadas pelos clientes aparecerão aqui."
            />
          ) : (
            <DataTable
              columns={recentProposalColumns}
              rows={recentProposals}
              getRowId={(proposal) => proposal.id}
              onRowClick={(proposal) => router.push(`/proposals/${proposal.id}`)}
              hideActions
            />
          )}
        </TablePanel>
      ) : null}

      <WhatsappConnectDialog
        open={connectOpen}
        onOpenChange={setConnectOpen}
        onConnected={showConnectedToast}
      />
      <WhatsappManageDialog
        open={manageOpen}
        onOpenChange={setManageOpen}
        onDisconnected={showDisconnectedToast}
      />
      <Toast open={toastMessage !== null} message={toastMessage ?? ""} onClose={hideToast} />
    </div>
  )
}
