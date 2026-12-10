"use client"

import { PackageIcon, PackagePlusIcon, SearchIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/button"
import { columnSortValues, DataTable, type DataTableColumn } from "@/components/data-table"
import { EmptyState } from "@/components/empty-state"
import { ErrorNote } from "@/components/error-note"
import { FilterSelect } from "@/components/filter-select"
import { PageHeader } from "@/components/page-header"
import { Pagination } from "@/components/pagination"
import { SearchInput } from "@/components/search-input"
import { SectionTabs } from "@/components/section-tabs"
import { SegmentedControl } from "@/components/segmented-control"
import { TablePanel } from "@/components/table-panel"
import { TableSkeleton } from "@/components/table-skeleton"
import { Tag } from "@/components/tag"
import { type CreditProduct, useDeleteProduct, useProducts } from "@/features/products"
import { applyClientTable } from "@/hooks/use-client-table.hook"
import { useUrlFilter } from "@/hooks/use-url-filter.hook"
import { useUrlTableState } from "@/hooks/use-url-table-state.hook"
import { ACTIVE_FILTER_OPTIONS, matchesActiveFilter, useActiveFilter } from "@/lib/active-filter"
import { formatDate } from "@/lib/format"
import { Can, useHasScope } from "@/lib/scopes"

// Figma T10: Produto ↑ · Fornecedor · Classificação · Público · Criado em · Ações.
function audienceLabel(product: CreditProduct): string {
  const pj = product.clientTypes.includes("CORPORATE")
  const pf = product.clientTypes.includes("INDIVIDUAL")
  return pj && pf ? "PJ e PF" : pj ? "PJ" : "PF"
}

const columns: DataTableColumn<CreditProduct>[] = [
  {
    key: "name",
    header: "Produto",
    sortValue: (product) => product.name,
    cell: (product) => <span className="text-text-primary">{product.name}</span>,
  },
  {
    key: "supplier",
    header: "Fornecedor",
    sortValue: (product) => product.supplier ?? "",
    cell: (product) => (
      <span className="font-semibold text-brand-secondary">{product.supplier ?? "—"}</span>
    ),
  },
  {
    key: "class",
    header: "Classificação",
    sortValue: (product) => product.class ?? "",
    cell: (product) => (product.class ? <Tag>{product.class}</Tag> : <span>—</span>),
  },
  {
    key: "clientTypes",
    header: "Público",
    sortValue: (product) => audienceLabel(product),
    cell: (product) => <Tag>{audienceLabel(product)}</Tag>,
  },
  {
    key: "createdAt",
    header: "Criado em",
    sortValue: (product) => product.createdAt,
    cell: (product) => <span className="text-text-secondary">{formatDate(product.createdAt)}</span>,
  },
]

export default function ProductsPage() {
  const router = useRouter()
  const canDelete = useHasScope()("products:delete")
  const { data: products, isLoading, error } = useProducts()
  const deleteProduct = useDeleteProduct()
  const { state, setSearch, toggleSort, setPage } = useUrlTableState({ sortKey: "name" })
  const [supplierFilter, setSupplierFilter] = useUrlFilter("fornecedor")
  const [situacao, setSituacao] = useActiveFilter()

  // Filtro por ID do fornecedor (P26): nomes iguais não se misturam.
  const supplierOptions = [
    ...new Map(
      (products ?? [])
        .filter((p) => p.supplierId && p.supplier)
        .map((p) => [p.supplierId as string, p.supplier as string]),
    ),
  ]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label, "pt-BR"))
  const items = (products ?? []).filter(
    (p) => (!supplierFilter || p.supplierId === supplierFilter) && matchesActiveFilter(p, situacao),
  )
  const { rows, totalItems, totalPages, page, pageSize } = applyClientTable({
    items,
    state,
    searchText: (product) => [product.code, product.name, product.supplier ?? ""].join(" "),
    getSortValue: columnSortValues(columns),
    defaultSortKey: "name",
    pageSize: 10,
  })

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Produtos & Parceiros"
        description="Portfólio de produtos de crédito disponíveis nas propostas."
        actions={
          <Can scope="products:create">
            <Button onClick={() => router.push("/products/new")}>+ Novo produto</Button>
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
              placeholder="Buscar por código, nome ou fornecedor"
              containerClassName="max-w-[380px]"
            />
            <FilterSelect
              label="Fornecedor"
              value={supplierFilter}
              options={supplierOptions}
              onValueChange={(value) => {
                setSupplierFilter(value)
              }}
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
          <ErrorNote>Não foi possível carregar os produtos. {error.message}</ErrorNote>
        ) : (products ?? []).length === 0 ? (
          <EmptyState
            icon={<PackageIcon className="size-5" />}
            title="Nenhum produto cadastrado"
            description="Os produtos do portfólio aparecerão aqui."
            actions={
              <Can scope="products:create">
                <Link href="/products/new">
                  <Button variant="outline">
                    <PackagePlusIcon />
                    Cadastrar novo produto
                  </Button>
                </Link>
              </Can>
            }
          />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<SearchIcon className="size-5" />}
            title="Nenhum resultado encontrado"
            description={
              state.search
                ? `Não encontramos produtos para “${state.search}”.`
                : "Nenhum produto corresponde aos filtros escolhidos."
            }
          />
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            getRowId={(product) => product.id}
            onRowClick={(product) => router.push(`/products/${product.id}`)}
            onEdit={(product) => router.push(`/products/${product.id}`)}
            onDelete={
              canDelete
                ? async (product) => {
                    await deleteProduct.mutateAsync(product.id)
                  }
                : undefined
            }
            canDelete={(product) => product.isActive !== false}
            deleteLabel="Desativar"
            deleteConfirmTitle={(product) => `Desativar produto "${product.name}"?`}
            deleteConfirmDescription={(product) =>
              `O produto "${product.name}" (${product.code}) deixará de estar ativo nas propostas.`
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
