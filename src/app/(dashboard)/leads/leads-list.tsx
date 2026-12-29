"use client"

import { InboxIcon, PaperclipIcon, SearchIcon } from "lucide-react"
import { useMemo } from "react"
import { columnSortValues, DataTable, type DataTableColumn } from "@/components/data-table"
import { EmptyState } from "@/components/empty-state"
import { ErrorNote } from "@/components/error-note"
import { FilterSelect } from "@/components/filter-select"
import { PageHeader } from "@/components/page-header"
import { Pagination } from "@/components/pagination"
import { SearchInput } from "@/components/search-input"
import { StatusBadge } from "@/components/status-badge"
import { TablePanel } from "@/components/table-panel"
import { TableSkeleton } from "@/components/table-skeleton"
import {
  LEAD_KIND_LABELS,
  LEAD_KINDS,
  LEAD_STATUS_LABELS,
  LEAD_STATUS_TONES,
  LEAD_STATUSES,
  type Lead,
  type LeadKind,
  type LeadStatus,
  useLeads,
} from "@/features/leads"
import { usePartners } from "@/features/partners"
import { applyClientTable } from "@/hooks/use-client-table.hook"
import { useUrlFilter } from "@/hooks/use-url-filter.hook"
import { useUrlTableState } from "@/hooks/use-url-table-state.hook"
import { formatDateTime, maskPhone } from "@/lib/format"
import { LeadDialog } from "./lead-dialog"

const KIND_OPTIONS = LEAD_KINDS.map((value) => ({ value, label: LEAD_KIND_LABELS[value] }))
const STATUS_OPTIONS = LEAD_STATUSES.map((value) => ({ value, label: LEAD_STATUS_LABELS[value] }))

const columns: DataTableColumn<Lead>[] = [
  {
    key: "name",
    header: "Nome",
    mobile: "title",
    sortValue: (lead) => lead.name,
    className: "max-w-[180px]",
    cell: (lead) => (
      <span className="block truncate font-semibold text-text-primary">{lead.name}</span>
    ),
  },
  {
    key: "kind",
    header: "Formulário",
    sortValue: (lead) => LEAD_KIND_LABELS[lead.kind],
    cell: (lead) => (
      <span className="block min-w-[108px] max-w-[150px] whitespace-normal text-text-secondary">
        {LEAD_KIND_LABELS[lead.kind]}
        {lead.invited ? (
          <span className="block truncate text-xs text-primary">
            Convite: {lead.inviter?.name ?? "Creditamos"}
          </span>
        ) : null}
      </span>
    ),
  },
  {
    key: "contact",
    header: "WhatsApp",
    sortValue: (lead) => lead.phone,
    cell: (lead) => (
      <span className="whitespace-nowrap text-text-secondary tabular-nums">
        {maskPhone(lead.phone)}
      </span>
    ),
  },
  {
    key: "documents",
    header: "Anexos",
    sortValue: (lead) => lead.documents.length,
    cell: (lead) =>
      lead.documents.length ? (
        <span className="inline-flex items-center gap-1 text-text-secondary tabular-nums">
          <PaperclipIcon className="size-3.5" aria-hidden />
          {lead.documents.length}
        </span>
      ) : (
        <span className="text-text-placeholder">—</span>
      ),
  },
  {
    key: "createdAt",
    header: "Recebido em",
    sortValue: (lead) => lead.createdAt,
    cell: (lead) => (
      <span className="whitespace-nowrap text-text-secondary">
        {formatDateTime(lead.createdAt)}
      </span>
    ),
  },
  {
    key: "status",
    header: "Status",
    sortValue: (lead) => LEAD_STATUSES.indexOf(lead.status),
    className: "whitespace-nowrap",
    cell: (lead) => (
      <span className="flex flex-col items-start gap-1">
        <StatusBadge tone={LEAD_STATUS_TONES[lead.status]}>
          {LEAD_STATUS_LABELS[lead.status]}
        </StatusBadge>
        {lead.registration && !lead.registration.completedAt && !lead.client ? (
          <span className="text-xs text-status-awaiting-fg">Aguardando Link 2</span>
        ) : null}
      </span>
    ),
  },
]

/**
 * Contatos e cadastros enviados pelos formulários da landing (contato, parceiros,
 * concessionárias, transportadoras, associações e pedidos de financiamento).
 */
export function LeadsList() {
  const [kindFilter, setKindFilter] = useUrlFilter("formulario")
  const [statusFilter, setStatusFilter] = useUrlFilter("status")
  const [openId, setOpenId] = useUrlFilter("contato")
  const [inviteFilter, setInviteFilter] = useUrlFilter("convite")
  const { data: partners } = usePartners("all")
  const inviteOptions = useMemo(
    () => [
      { value: "any", label: "Qualquer convite" },
      { value: "creditamos", label: "Convite da Creditamos" },
      ...(partners ?? [])
        .filter((partner) => partner.inviteSignups > 0)
        .map((partner) => ({ value: partner.id, label: partner.name })),
    ],
    [partners],
  )
  const {
    data: leads,
    isLoading,
    error,
  } = useLeads({
    kind: (kindFilter || undefined) as LeadKind | undefined,
    status: (statusFilter || undefined) as LeadStatus | undefined,
    inviter: inviteFilter || undefined,
  })
  const { state, setSearch, toggleSort, setPage } = useUrlTableState({
    sortKey: "createdAt",
    sortDirection: "desc",
  })

  const items = leads ?? []
  const { rows, totalItems, totalPages, page, pageSize } = applyClientTable({
    items,
    state,
    searchText: (lead) =>
      [lead.name, lead.email ?? "", lead.phone, lead.documentNumber ?? "", lead.message ?? ""].join(
        " ",
      ),
    getSortValue: columnSortValues(columns),
    defaultSortKey: "createdAt",
    pageSize: 10,
  })

  const hasFilters = Boolean(kindFilter || statusFilter || inviteFilter)
  const open = items.find((lead) => lead.id === openId) ?? null

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Contatos do site"
        description="Contatos e cadastros enviados pelos formulários da landing page."
      />

      <TablePanel
        toolbar={
          <>
            <SearchInput
              value={state.search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por nome, e-mail, telefone ou CPF/CNPJ"
            />
            <FilterSelect
              label="Formulário"
              value={kindFilter}
              options={KIND_OPTIONS}
              onValueChange={setKindFilter}
            />
            <FilterSelect
              label="Convite"
              value={inviteFilter}
              options={inviteOptions}
              onValueChange={setInviteFilter}
            />
            <FilterSelect
              label="Status"
              value={statusFilter}
              options={STATUS_OPTIONS}
              onValueChange={setStatusFilter}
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
          <ErrorNote>Não foi possível carregar os contatos. {error.message}</ErrorNote>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<InboxIcon className="size-5" />}
            title="Nenhum contato encontrado"
            description={
              hasFilters
                ? "Não há contatos com os filtros selecionados."
                : "Os contatos e cadastros enviados pelo site aparecem aqui."
            }
          />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<SearchIcon className="size-5" />}
            title="Nenhum resultado encontrado"
            description={`Não encontramos contatos para “${state.search}”.`}
          />
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            getRowId={(lead) => lead.id}
            onRowClick={(lead) => setOpenId(lead.id)}
            sortKey={state.sortKey}
            sortDirection={state.sortDirection}
            onSortChange={(column) => toggleSort(column.key)}
            hideActions
          />
        )}
      </TablePanel>

      <LeadDialog lead={open} onClose={() => setOpenId("")} />
    </div>
  )
}
