"use client"

import { KeyRoundIcon, SearchIcon } from "lucide-react"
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
import type { Role } from "@/features/roles"
import { useDeleteRole, useRoles } from "@/features/roles"
import { applyClientTable } from "@/hooks/use-client-table.hook"
import { useUrlTableState } from "@/hooks/use-url-table-state.hook"
import { ACTIVE_FILTER_OPTIONS, matchesActiveFilter, useActiveFilter } from "@/lib/active-filter"
import { Can, useHasScope } from "@/lib/scopes"

// Figma T16: Perfil ↑ · Descrição · Permissões · Usuários · Status · Ações.
const columns: DataTableColumn<Role>[] = [
  {
    key: "name",
    header: "Perfil",
    sortValue: (role) => role.name,
    cell: (role) => <span className="font-medium text-text-primary">{role.name}</span>,
  },
  {
    key: "description",
    header: "Descrição",
    sortValue: (role) => role.description ?? "",
    className: "max-w-[300px]",
    cell: (role) => (
      <span className="block truncate text-text-secondary">{role.description ?? "—"}</span>
    ),
  },
  {
    key: "scopes",
    header: "Permissões",
    sortValue: (role) => role.scopes.length,
    cell: (role) => (
      <span className="whitespace-nowrap text-text-secondary tabular-nums">
        {role.scopes.length} {role.scopes.length === 1 ? "permissão" : "permissões"}
      </span>
    ),
  },
  {
    key: "userCount",
    header: "Usuários",
    sortValue: (role) => role.userCount,
    cell: (role) => <span className="text-text-secondary tabular-nums">{role.userCount}</span>,
  },
  {
    key: "isActive",
    header: "Status",
    sortValue: (role) => (role.isActive ? "A" : "B"),
    cell: (role) => (
      <StatusBadge tone={role.isActive ? "success" : "muted"}>
        {role.isActive ? "Ativo" : "Inativo"}
      </StatusBadge>
    ),
  },
]

const PROTECTED_ROLES = new Set(["SUPER_ADMIN"])

export default function RolesPage() {
  const router = useRouter()
  const canDelete = useHasScope()("roles:delete")
  const [situacao, setSituacao] = useActiveFilter()
  const { data: roles, isLoading, error } = useRoles()
  const deleteRole = useDeleteRole()
  const { state, setSearch, toggleSort, setPage } = useUrlTableState({ sortKey: "name" })

  const allRoles = roles ?? []
  const items = allRoles.filter((role) => matchesActiveFilter(role, situacao))
  const { rows, totalItems, totalPages, page, pageSize } = applyClientTable({
    items,
    state,
    searchText: (role) => [role.name, role.description ?? ""].join(" "),
    getSortValue: columnSortValues(columns),
    defaultSortKey: "name",
    pageSize: 10,
  })

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Equipe & Acessos"
        description="Perfis de acesso e as permissões concedidas a cada um."
        actions={
          <Can scope="roles:create">
            <Button onClick={() => router.push("/roles/new")}>+ Novo perfil</Button>
          </Can>
        }
      />
      <SectionTabs section="team-access" />

      <TablePanel
        toolbar={
          <>
            <SearchInput
              value={state.search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por nome ou descrição"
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
          <ErrorNote>Não foi possível carregar os perfis. {error.message}</ErrorNote>
        ) : allRoles.length === 0 ? (
          <EmptyState
            icon={<KeyRoundIcon className="size-5" />}
            title="Nenhum perfil cadastrado"
            description="Os perfis de acesso aparecerão aqui."
          />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<SearchIcon className="size-5" />}
            title="Nenhum resultado encontrado"
            description={
              state.search
                ? `Não encontramos perfis para “${state.search}”.`
                : `Nenhum registro com o status escolhido.`
            }
          />
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            getRowId={(role) => role.id}
            onRowClick={(role) => router.push(`/roles/${role.id}`)}
            onEdit={(role) => router.push(`/roles/${role.id}`)}
            onDelete={
              canDelete
                ? async (role) => {
                    await deleteRole.mutateAsync(role.id)
                  }
                : undefined
            }
            canDelete={(role) =>
              role.isActive !== false && !PROTECTED_ROLES.has(role.name) && role.userCount === 0
            }
            deleteLabel="Desativar"
            deleteConfirmTitle={(role) => `Desativar perfil "${role.name}"?`}
            deleteConfirmDescription={(role) =>
              `O perfil "${role.name}" deixa de poder ser atribuído. Ele continua na lista como Inativo e pode ser reativado depois.`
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
