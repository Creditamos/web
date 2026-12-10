"use client"

import { BanknoteIcon, SearchIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/button"
import { columnSortValues, DataTable, type DataTableColumn } from "@/components/data-table"
import { EmptyState } from "@/components/empty-state"
import { ErrorNote } from "@/components/error-note"
import { PageHeader } from "@/components/page-header"
import { Pagination } from "@/components/pagination"
import { SearchInput } from "@/components/search-input"
import { SectionTabs } from "@/components/section-tabs"
import { SegmentedControl } from "@/components/segmented-control"
import { StatusBadge } from "@/components/status-badge"
import { TablePanel } from "@/components/table-panel"
import { TableSkeleton } from "@/components/table-skeleton"
import type { Supplier } from "@/features/suppliers"
import { useDeleteSupplier, useSuppliers } from "@/features/suppliers"
import { applyClientTable } from "@/hooks/use-client-table.hook"
import { useUrlTableState } from "@/hooks/use-url-table-state.hook"
import { ACTIVE_FILTER_OPTIONS, useActiveFilter } from "@/lib/active-filter"
import { formatDate } from "@/lib/format"
import { Can, useHasScope } from "@/lib/scopes"

// Figma T11: Fornecedor ↑ ("código · nome") · Status · Criado em · Ações.
const columns: DataTableColumn<Supplier>[] = [
  {
    key: "name",
    header: "Fornecedor",
    sortValue: (supplier) => supplier.name,
    cell: (supplier) => (
      <span className="text-text-primary">
        {supplier.code} · {supplier.name}
      </span>
    ),
  },
  {
    key: "isActive",
    header: "Status",
    sortValue: (supplier) => (supplier.isActive ? "A" : "B"),
    cell: (supplier) => (
      <StatusBadge tone={supplier.isActive ? "success" : "muted"}>
        {supplier.isActive ? "Ativo" : "Inativo"}
      </StatusBadge>
    ),
  },
  {
    key: "createdAt",
    header: "Criado em",
    sortValue: (supplier) => supplier.createdAt,
    cell: (supplier) => (
      <span className="text-text-secondary">{formatDate(supplier.createdAt)}</span>
    ),
  },
]

export default function SuppliersPage() {
  const router = useRouter()
  const canDelete = useHasScope()("suppliers:delete")
  const [situacao, setSituacao] = useActiveFilter()
  const { data: suppliers, isLoading, error } = useSuppliers(situacao)
  const deleteSupplier = useDeleteSupplier()
  const { state, setSearch, toggleSort, setPage } = useUrlTableState({ sortKey: "name" })

  const items = suppliers ?? []
  const { rows, totalItems, totalPages, page, pageSize } = applyClientTable({
    items,
    state,
    searchText: (supplier) =>
      [
        supplier.code,
        supplier.name,
        supplier.class?.name ?? "",
        supplier.subclass?.name ?? "",
      ].join(" "),
    getSortValue: columnSortValues(columns),
    defaultSortKey: "name",
    pageSize: 10,
  })

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Produtos & Parceiros"
        description="Instituições parceiras que originam produtos de crédito."
        actions={
          <Can scope="suppliers:create">
            <Button onClick={() => router.push("/suppliers/new")}>+ Novo fornecedor</Button>
          </Can>
        }
      />
      <SectionTabs section="products-partners" />

      <TablePanel
        toolbar={
          <>
            <SearchInput
              value={state.search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por código ou nome"
              containerClassName="max-w-[380px]"
            />
            <SegmentedControl
              options={ACTIVE_FILTER_OPTIONS}
              value={situacao}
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
          <ErrorNote>Não foi possível carregar os fornecedores. {error.message}</ErrorNote>
        ) : items.length === 0 && situacao === "active" ? (
          <EmptyState
            icon={<BanknoteIcon className="size-5" />}
            title="Nenhum fornecedor cadastrado"
            description="Os fornecedores aparecerão aqui depois de cadastrados."
          />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<SearchIcon className="size-5" />}
            title="Nenhum resultado encontrado"
            description={
              state.search
                ? `Não encontramos fornecedores para “${state.search}”.`
                : `Nenhum registro com o status escolhido.`
            }
          />
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            getRowId={(supplier) => supplier.id}
            onRowClick={(supplier) => router.push(`/suppliers/${supplier.id}`)}
            onEdit={(supplier) => router.push(`/suppliers/${supplier.id}`)}
            onDelete={
              canDelete
                ? async (supplier) => {
                    await deleteSupplier.mutateAsync(supplier.id)
                  }
                : undefined
            }
            canDelete={(supplier) => supplier.isActive !== false}
            deleteLabel="Desativar"
            deleteConfirmTitle={(supplier) => `Desativar fornecedor "${supplier.name}"?`}
            deleteConfirmDescription={(supplier) =>
              `${supplier.name} (${supplier.code}) sai dos seletores de novos produtos e operadores. Os cadastros ligados a ele continuam, e o fornecedor pode ser reativado depois (filtro Inativos).`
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
