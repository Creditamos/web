"use client"

import { FileTextIcon, SearchIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Button } from "@/components/button"
import { columnSortValues, DataTable, type DataTableColumn } from "@/components/data-table"
import { EmptyState } from "@/components/empty-state"
import { ErrorNote } from "@/components/error-note"
import { FilterSelect } from "@/components/filter-select"
import { NewProposalDialog } from "@/components/new-proposal-dialog"
import { PageHeader } from "@/components/page-header"
import { Pagination } from "@/components/pagination"
import { SearchInput } from "@/components/search-input"
import { StatusBadge } from "@/components/status-badge"
import { TablePanel } from "@/components/table-panel"
import { TableSkeleton } from "@/components/table-skeleton"
import { Tag } from "@/components/tag"
import { useProducts } from "@/features/products"
import {
  type CreditProposal,
  isHealthProposal,
  PROPOSAL_STATUS_LABELS,
  PROPOSAL_STATUS_TONES,
  PROPOSAL_STATUSES,
  type ProposalStatusEnum,
  proposalCode,
  proposalOperatorName,
  proposalProductName,
  proposalStatusLabel,
  proposalSupplierName,
  useProposals,
} from "@/features/proposals"
import { applyClientTable } from "@/hooks/use-client-table.hook"
import { useUrlFilter } from "@/hooks/use-url-filter.hook"
import { useUrlTableState } from "@/hooks/use-url-table-state.hook"
import { formatDateTime, formatRequestedAmount } from "@/lib/format"
import { Can } from "@/lib/scopes"

// Figma T06 lista 5 status; o filtro traz os 9, na ordem do fluxo (P14). Com só os 5, uma
// proposta "Enviada ao banco" ou "Cancelada" não tinha como ser filtrada, e um link com
// ?status=CANCELLED mostrava "Status: Todos" com a lista filtrada.
const STATUS_OPTIONS: Array<{ value: ProposalStatusEnum; label: string }> = PROPOSAL_STATUSES.map(
  (value) => ({ value, label: PROPOSAL_STATUS_LABELS[value] }),
)

// Figma T06: Proposta · Cliente · Produto · Valor · Criada em · Status (sem coluna de ações).
function isWithoutOperator(proposal: CreditProposal): boolean {
  return proposal.status === "AWAITING_OPERATOR" && !proposal.operator
}

/** F17: nenhum banco da ordem da linha atende a proposta. */
function isWithoutBank(proposal: CreditProposal): boolean {
  return proposal.status === "AWAITING_OPERATOR" && !proposal.supplier
}

const columns: DataTableColumn<CreditProposal>[] = [
  {
    key: "code",
    header: "Proposta",
    sortValue: (p) => p.externalKey ?? p.id,
    cell: (p) => <span className="text-text-primary">{proposalCode(p)}</span>,
  },
  {
    key: "client",
    header: "Cliente",
    mobile: "title",
    sortValue: (p) => p.client.name,
    className: "max-w-[160px]",
    cell: (p) => (
      <span className="block truncate font-semibold text-text-primary">{p.client.name}</span>
    ),
  },
  {
    key: "product",
    header: "Produto",
    sortValue: (p) => proposalProductName(p),
    className: "max-w-[210px]",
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
    sortValue: (p) => Number(p.requestedAmount),
    cell: (p) => (
      <span className="font-semibold whitespace-nowrap text-text-primary tabular-nums">
        {isHealthProposal(p) ? "Seguro Saúde" : formatRequestedAmount(p.requestedAmount)}
      </span>
    ),
  },
  {
    key: "createdAt",
    header: "Criada em",
    sortValue: (p) => p.createdAt,
    cell: (p) => (
      <span className="whitespace-nowrap text-text-secondary">{formatDateTime(p.createdAt)}</span>
    ),
  },
  {
    key: "status",
    header: "Status",
    sortValue: (p) => p.status,
    cell: (p) => (
      <span className="flex flex-wrap items-center gap-1.5">
        <StatusBadge tone={PROPOSAL_STATUS_TONES[p.status]}>
          {proposalStatusLabel(p.status, isHealthProposal(p))}
        </StatusBadge>
        {/* F07: ninguém atende o DDD e o banco não tem operador padrão. */}
        {isWithoutBank(p) ? (
          <Tag tone="alert">Sem banco</Tag>
        ) : isWithoutOperator(p) ? (
          <Tag tone="alert">Sem operador</Tag>
        ) : null}
        {/* F21: operador sem confirmar o termo há mais de 24 h, ou que recusou. */}
        {p.operatorTerm?.status === "DECLINED" ? (
          <Tag tone="alert">Operador recusou o termo</Tag>
        ) : p.operatorTerm?.overdue ? (
          <Tag tone="alert">Termo pendente +24 h</Tag>
        ) : null}
      </span>
    ),
  },
]

interface ProposalsListProps {
  /** Abre o modal "Nova proposta" ao montar (rota /proposals/new). */
  initialNewOpen?: boolean
}

export function ProposalsList({ initialNewOpen = false }: ProposalsListProps) {
  const router = useRouter()
  const [newOpen, setNewOpen] = useState(initialNewOpen)
  const [statusFilter, setStatusFilter] = useUrlFilter("status")
  const [productFilter, setProductFilter] = useUrlFilter("produto")
  const {
    data: proposals,
    isLoading,
    error,
  } = useProposals((statusFilter || undefined) as ProposalStatusEnum | undefined)
  const { data: products } = useProducts()
  const { state, setSearch, toggleSort, setPage } = useUrlTableState({
    sortKey: "createdAt",
    sortDirection: "desc",
  })

  const items = (proposals ?? []).filter(
    (proposal) => !productFilter || proposal.product?.id === productFilter,
  )
  const { rows, totalItems, totalPages, page, pageSize } = applyClientTable({
    items,
    state,
    searchText: (proposal) =>
      [
        proposalCode(proposal),
        proposal.externalKey ?? "",
        proposal.id,
        proposal.client.name,
        proposal.client.documentNumber ?? "",
        proposalProductName(proposal),
        proposalOperatorName(proposal) ?? "",
        // F02: também acha a proposta pelo banco.
        proposalSupplierName(proposal) ?? "",
      ].join(" "),
    getSortValue: columnSortValues(columns),
    defaultSortKey: "createdAt",
    pageSize: 10,
  })

  const hasFilters = Boolean(statusFilter || productFilter)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Propostas"
        description="Acompanhe e decida as propostas de crédito."
        actions={
          <Can scope="proposals:create">
            <Button onClick={() => setNewOpen(true)}>+ Nova proposta</Button>
          </Can>
        }
      />

      <TablePanel
        toolbar={
          <>
            <SearchInput
              value={state.search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por código, cliente, CPF/CNPJ, produto, operador ou banco"
            />
            <FilterSelect
              label="Status"
              value={statusFilter}
              options={STATUS_OPTIONS}
              onValueChange={(value) => {
                setStatusFilter(value)
              }}
            />
            <FilterSelect
              label="Produto"
              value={productFilter}
              options={(products ?? []).map((product) => ({
                value: product.id,
                label: product.name,
              }))}
              onValueChange={(value) => {
                setProductFilter(value)
              }}
            />
          </>
        }
        footer={
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={setPage}
          />
        }
      >
        {isLoading ? (
          <TableSkeleton rows={10} />
        ) : error ? (
          <ErrorNote>Não foi possível carregar as propostas. {error.message}</ErrorNote>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<FileTextIcon className="size-5" />}
            title="Nenhuma proposta encontrada"
            description={
              hasFilters
                ? "Não há propostas com os filtros selecionados."
                : "Envie a primeira proposta para começar."
            }
          />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<SearchIcon className="size-5" />}
            title="Nenhum resultado encontrado"
            description={`Não encontramos propostas para “${state.search}”.`}
          />
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            getRowId={(proposal) => proposal.id}
            onRowClick={(proposal) => router.push(`/proposals/${proposal.id}`)}
            sortKey={state.sortKey}
            sortDirection={state.sortDirection}
            onSortChange={(column) => toggleSort(column.key)}
            hideActions
          />
        )}
      </TablePanel>

      <NewProposalDialog
        open={newOpen}
        onOpenChange={(open) => {
          setNewOpen(open)
          // Fechou o modal aberto pela rota /proposals/new: volta para a lista.
          if (!open && initialNewOpen) router.replace("/proposals")
        }}
      />
    </div>
  )
}
