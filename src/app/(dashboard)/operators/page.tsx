"use client"

import { MapPinIcon, SearchIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/button"
import { columnSortValues, DataTable, type DataTableColumn } from "@/components/data-table"
import { EmptyState } from "@/components/empty-state"
import { ErrorNote } from "@/components/error-note"
import { FilterSelect } from "@/components/filter-select"
import { OperatorCoverageNotice } from "@/components/operator-coverage-notice"
import { PageHeader } from "@/components/page-header"
import { Pagination } from "@/components/pagination"
import { SearchInput } from "@/components/search-input"
import { SectionTabs } from "@/components/section-tabs"
import { SegmentedControl } from "@/components/segmented-control"
import { StatusBadge } from "@/components/status-badge"
import { TablePanel } from "@/components/table-panel"
import { TableSkeleton } from "@/components/table-skeleton"
import { Tag } from "@/components/tag"
import type { Operator } from "@/features/operators"
import { useDeleteOperator, useOperators } from "@/features/operators"
import { useProducts } from "@/features/products"
import { applyClientTable } from "@/hooks/use-client-table.hook"
import { useUrlFilter } from "@/hooks/use-url-filter.hook"
import { useUrlTableState } from "@/hooks/use-url-table-state.hook"
import { summarizeAreaCodes } from "@/lib/area-codes"
import { formatDate, formatPhoneIntl } from "@/lib/format"
import { Can, useHasScope } from "@/lib/scopes"

type ActiveFilter = "all" | "active" | "inactive"

const ACTIVE_OPTIONS: Array<{ value: ActiveFilter; label: string }> = [
  { value: "all", label: "Todos" },
  { value: "active", label: "Ativos" },
  { value: "inactive", label: "Inativos" },
]

// Figma T12: Operador ↑ · Banco · Telefone · Status · Criado em · Ações.
const columns: DataTableColumn<Operator>[] = [
  {
    key: "fullName",
    header: "Operador",
    sortValue: (operator) => operator.fullName,
    cell: (operator) => (
      <span className="flex items-center gap-2 text-text-primary">
        {operator.fullName}
        {operator.isDefault ? <Tag>Padrão</Tag> : null}
      </span>
    ),
  },
  {
    key: "supplier",
    header: "Banco",
    sortValue: (operator) => operator.supplier?.name ?? "",
    cell: (operator) =>
      operator.supplier ? (
        <span className="text-text-secondary">
          {operator.supplier.code} · {operator.supplier.name}
        </span>
      ) : (
        <span className="text-text-placeholder">—</span>
      ),
  },
  {
    key: "products",
    header: "Produtos",
    sortValue: (operator) => operator.products.length,
    cell: (operator) => (
      <span
        className="whitespace-nowrap text-text-secondary"
        title={operator.products.map((product) => product.name).join(", ")}
      >
        {operator.products.length === 0
          ? "—"
          : operator.products.length <= 2
            ? operator.products.map((product) => product.name).join(", ")
            : `${operator.products.length} produtos`}
      </span>
    ),
  },
  {
    key: "areaCodes",
    header: "DDDs",
    sortValue: (operator) => operator.areaCodes.length,
    cell: (operator) => (
      <span
        className="line-clamp-2 max-w-[260px] text-text-secondary"
        title={operator.areaCodes.join(", ")}
      >
        {summarizeAreaCodes(operator.areaCodes)}
      </span>
    ),
  },
  {
    key: "phone",
    header: "Telefone",
    sortValue: (operator) => operator.phone ?? "",
    cell: (operator) => (
      <span className="whitespace-nowrap text-text-secondary">
        {formatPhoneIntl(operator.phone)}
      </span>
    ),
  },
  {
    key: "isActive",
    header: "Status",
    sortValue: (operator) => (operator.isActive ? "A" : "B"),
    cell: (operator) => (
      <StatusBadge tone={operator.isActive ? "success" : "muted"}>
        {operator.isActive ? "Ativo" : "Inativo"}
      </StatusBadge>
    ),
  },
  {
    key: "createdAt",
    header: "Criado em",
    sortValue: (operator) => operator.createdAt,
    cell: (operator) => (
      <span className="text-text-secondary">{formatDate(operator.createdAt)}</span>
    ),
  },
]

export default function OperatorsPage() {
  const router = useRouter()
  const canDelete = useHasScope()("operators:delete")
  const [situacao, setSituacao] = useUrlFilter("situacao", "all")
  const activeFilter: ActiveFilter = (["all", "active", "inactive"] as const).includes(
    situacao as ActiveFilter,
  )
    ? (situacao as ActiveFilter)
    : "all"
  const [productId, setProductId] = useUrlFilter("produto", "")
  const { data: products } = useProducts()
  const productOptions = (products ?? [])
    .filter((product) => product.isActive)
    .map((product) => ({
      value: product.id,
      label: `${product.supplier ?? ""} · ${product.name}`,
    }))
  const {
    data: operators,
    isLoading,
    error,
  } = useOperators(
    activeFilter === "all" ? undefined : activeFilter === "active",
    productId || undefined,
  )
  const deleteOperator = useDeleteOperator()
  const { state, setSearch, toggleSort, setPage } = useUrlTableState({ sortKey: "fullName" })

  const items = operators ?? []
  const { rows, totalItems, totalPages, page, pageSize } = applyClientTable({
    items,
    state,
    searchText: (operator) =>
      [
        operator.code,
        operator.fullName,
        operator.supplier?.name ?? "",
        operator.supplier?.code ?? "",
        operator.phone ?? "",
      ].join(" "),
    getSortValue: columnSortValues(columns),
    defaultSortKey: "fullName",
    pageSize: 10,
  })

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Produtos & Parceiros"
        description="Operadores dos bancos parceiros que atendem as propostas de crédito."
        actions={
          <Can scope="operators:create">
            <Button onClick={() => router.push("/operators/new")}>+ Novo operador</Button>
          </Can>
        }
      />
      <SectionTabs section="products-partners" />

      <OperatorCoverageNotice />

      <TablePanel
        toolbar={
          // Busca primeiro e filtro ao lado, como nas outras listas (P14).
          <>
            <SearchInput
              value={state.search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por nome, banco ou telefone"
              containerClassName="max-w-[380px]"
            />
            <FilterSelect
              label="Produto"
              value={productId}
              options={productOptions}
              onValueChange={setProductId}
            />
            <SegmentedControl
              options={ACTIVE_OPTIONS}
              value={activeFilter}
              onValueChange={setSituacao}
              aria-label="Filtrar por status"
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
          <TableSkeleton />
        ) : error ? (
          <ErrorNote>Não foi possível carregar os operadores. {error.message}</ErrorNote>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<MapPinIcon className="size-5" />}
            title="Nenhum operador cadastrado"
            description="Os operadores aparecerão aqui depois de cadastrados."
          />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<SearchIcon className="size-5" />}
            title="Nenhum resultado encontrado"
            description={`Não encontramos operadores para “${state.search}”.`}
          />
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            getRowId={(operator) => operator.id}
            onRowClick={(operator) => router.push(`/operators/${operator.id}`)}
            onEdit={(operator) => router.push(`/operators/${operator.id}`)}
            onDelete={
              canDelete
                ? async (operator) => {
                    await deleteOperator.mutateAsync(operator.id)
                  }
                : undefined
            }
            canDelete={(operator) => operator.isActive}
            deleteLabel="Desativar"
            deleteConfirmTitle={(operator) => `Desativar operador "${operator.fullName}"?`}
            deleteConfirmDescription={(operator) =>
              `O operador ${operator.fullName} (${operator.code}) deixará de aparecer nas listas.`
            }
            sortKey={state.sortKey}
            sortDirection={state.sortDirection}
            onSortChange={(column) => toggleSort(column.key)}
          />
        )}
      </TablePanel>
    </div>
  )
}
