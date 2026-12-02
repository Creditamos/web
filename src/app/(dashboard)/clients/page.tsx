"use client"

import { SearchIcon, UserPlusIcon, UsersIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/button"
import { columnSortValues, DataTable, type DataTableColumn } from "@/components/data-table"
import { EmptyState } from "@/components/empty-state"
import { ErrorNote } from "@/components/error-note"
import { PageHeader } from "@/components/page-header"
import { Pagination } from "@/components/pagination"
import { SearchInput } from "@/components/search-input"
import { StatusBadge } from "@/components/status-badge"
import { TablePanel } from "@/components/table-panel"
import { TableSkeleton } from "@/components/table-skeleton"
import { Tag } from "@/components/tag"
import { type Client, useClients, useDeleteClient } from "@/features/clients"
import { applyClientTable } from "@/hooks/use-client-table.hook"
import { useUrlTableState } from "@/hooks/use-url-table-state.hook"
import { formatDate } from "@/lib/format"
import { Can } from "@/lib/scopes"

/** Regra provisória de "Cadastro incompleto" (ver P22). */
function isIncomplete(client: Client): boolean {
  return !client.phone || !client.bankCode || !client.account || !client.frontDocumentUrl
}

function clientTypeLabel(client: Client): string {
  if (client.personType === "CORPORATE") return client.headquarters ? "Filial" : "Matriz"
  return "Vendedor"
}

// Figma T05: Cliente ↑ · Classificação · Tipo · Status · Criado em · Ações.
const columns: DataTableColumn<Client>[] = [
  {
    key: "name",
    header: "Cliente",
    sortValue: (client) => client.name,
    className: "h-[62px]",
    cell: (client) => (
      <div className="flex flex-col items-start gap-1">
        <span className="max-w-[280px] font-medium whitespace-normal text-text-primary">
          {client.name}
        </span>
        {isIncomplete(client) ? <Tag tone="alert">Cadastro incompleto</Tag> : null}
      </div>
    ),
  },
  {
    key: "class",
    header: "Classificação",
    sortValue: (client) => client.class?.name ?? "",
    cell: (client) =>
      client.class || client.subclass ? (
        <div className="flex flex-wrap gap-1.5">
          {client.class ? (
            <Tag>
              {client.class.code} · {client.class.name}
            </Tag>
          ) : null}
          {client.subclass ? (
            <Tag>
              {client.subclass.code} · {client.subclass.name}
            </Tag>
          ) : null}
        </div>
      ) : (
        <span className="text-text-placeholder">—</span>
      ),
  },
  {
    key: "personType",
    header: "Tipo",
    sortValue: (client) => clientTypeLabel(client),
    cell: (client) => <Tag>{clientTypeLabel(client)}</Tag>,
  },
  {
    key: "status",
    header: "Status",
    sortValue: (client) => (client.isActive ? "0" : "1"),
    cell: (client) => (
      <StatusBadge tone={client.isActive ? "success" : "muted"}>
        {client.isActive ? "Ativo" : "Inativo"}
      </StatusBadge>
    ),
  },
  {
    key: "createdAt",
    header: "Criado em",
    sortValue: (client) => client.createdAt,
    cell: (client) => <span className="text-text-secondary">{formatDate(client.createdAt)}</span>,
  },
]

export default function ClientsPage() {
  const router = useRouter()
  const { data: clients, isLoading, error } = useClients()
  const deleteClient = useDeleteClient()
  const { state, setSearch, toggleSort, setPage } = useUrlTableState({ sortKey: "name" })

  const items = clients ?? []
  const { rows, totalItems, totalPages, page, pageSize } = applyClientTable({
    items,
    state,
    searchText: (client) =>
      [client.name, client.code, client.documentNumber, client.class?.name ?? ""].join(" "),
    getSortValue: columnSortValues(columns),
    defaultSortKey: "name",
    pageSize: 10,
  })

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Clientes"
        description="Carteira de clientes da operação."
        actions={
          <Can scope="clients:create">
            <Link href="/clients/new">
              <Button>+ Novo cliente</Button>
            </Link>
          </Can>
        }
      />

      <TablePanel
        toolbar={
          <SearchInput
            value={state.search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por nome, código ou documento"
            containerClassName="max-w-[420px]"
          />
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
          <ErrorNote>Não foi possível carregar os clientes. {error.message}</ErrorNote>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<UsersIcon className="size-5" />}
            title="Nenhum cliente cadastrado"
            description="Cadastre o primeiro cliente para começar a montar a carteira."
            actions={
              <Can scope="clients:create">
                <Link href="/clients/new">
                  <Button variant="outline">
                    <UserPlusIcon />
                    Novo cliente
                  </Button>
                </Link>
              </Can>
            }
          />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<SearchIcon className="size-5" />}
            title="Nenhum resultado encontrado"
            description={`Não encontramos clientes para “${state.search}”.`}
          />
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            getRowId={(client) => client.id}
            onRowClick={(client) => router.push(`/clients/${client.id}`)}
            onEdit={(client) => router.push(`/clients/${client.id}`)}
            onDelete={async (client) => {
              await deleteClient.mutateAsync(client.id)
            }}
            deleteConfirmTitle={(client) => `Excluir cliente "${client.name}"?`}
            deleteConfirmDescription={(client) =>
              `O cliente ${client.name} (${client.code}) será excluído definitivamente.`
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
