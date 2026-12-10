"use client"

import { SearchIcon, UsersIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Button } from "@/components/button"
import { columnSortValues, DataTable, type DataTableColumn } from "@/components/data-table"
import { EmptyState } from "@/components/empty-state"
import { ErrorNote } from "@/components/error-note"
import { InviteUserDialog } from "@/components/invite-user-dialog"
import { PageHeader } from "@/components/page-header"
import { Pagination } from "@/components/pagination"
import { SearchInput } from "@/components/search-input"
import { SectionTabs } from "@/components/section-tabs"
import { SegmentedControl } from "@/components/segmented-control"
import { StatusBadge } from "@/components/status-badge"
import { TablePanel } from "@/components/table-panel"
import { TableSkeleton } from "@/components/table-skeleton"
import { Tag } from "@/components/tag"
import type { User } from "@/features/users"
import { useDeleteUser, userStatusBadge, useUsers } from "@/features/users"
import { applyClientTable } from "@/hooks/use-client-table.hook"
import { useUrlTableState } from "@/hooks/use-url-table-state.hook"
import { ACTIVE_FILTER_OPTIONS, matchesActiveFilter, useActiveFilter } from "@/lib/active-filter"
import { formatDate } from "@/lib/format"
import { Can, useHasScope } from "@/lib/scopes"

// Figma T15: Nome ↑ · E-mail · Perfil · Status · Último acesso · Ações.
const columns: DataTableColumn<User>[] = [
  {
    key: "name",
    header: "Nome",
    sortValue: (user) => user.name,
    cell: (user) => <span className="font-medium text-text-primary">{user.name}</span>,
  },
  {
    key: "email",
    header: "E-mail",
    sortValue: (user) => user.email,
    cell: (user) => <span className="text-text-secondary">{user.email}</span>,
  },
  {
    key: "roles",
    header: "Perfil",
    sortValue: (user) => user.roleNames.join(","),
    cell: (user) =>
      user.roleNames.length === 0 ? (
        <span className="text-text-placeholder">—</span>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {user.roleNames.map((role) => (
            <Tag key={role}>{role}</Tag>
          ))}
        </div>
      ),
  },
  {
    key: "isActive",
    header: "Status",
    sortValue: (user) => userStatusBadge(user).label,
    cell: (user) => {
      const badge = userStatusBadge(user)
      return <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
    },
  },
  {
    key: "lastLoginAt",
    header: "Último acesso",
    sortValue: (user) => user.lastLoginAt ?? "",
    cell: (user) => (
      <span className="text-text-secondary">
        {user.lastLoginAt
          ? formatDate(user.lastLoginAt)
          : user.status === "invited"
            ? "—"
            : "Nunca"}
      </span>
    ),
  },
]

export default function UsersPage() {
  const router = useRouter()
  const [inviteOpen, setInviteOpen] = useState(false)
  const canDelete = useHasScope()("users:delete")
  const [situacao, setSituacao] = useActiveFilter()
  const { data: users, isLoading, error } = useUsers()
  const deleteUser = useDeleteUser()
  const { state, setSearch, toggleSort, setPage } = useUrlTableState({ sortKey: "name" })

  const allUsers = users ?? []
  const items = allUsers.filter((user) => matchesActiveFilter(user, situacao))
  const { rows, totalItems, totalPages, page, pageSize } = applyClientTable({
    items,
    state,
    searchText: (user) => [user.name, user.email, ...user.roleNames].join(" "),
    getSortValue: columnSortValues(columns),
    defaultSortKey: "name",
    pageSize: 10,
  })

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Equipe & Acessos"
        description="Contas com acesso ao painel administrativo."
        actions={
          <Can scope="users:create">
            <Button onClick={() => setInviteOpen(true)}>+ Convidar usuário</Button>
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
              placeholder="Buscar por nome, e-mail ou perfil"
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
          <ErrorNote>Não foi possível carregar os usuários. {error.message}</ErrorNote>
        ) : allUsers.length === 0 ? (
          <EmptyState
            icon={<UsersIcon className="size-5" />}
            title="Nenhum usuário cadastrado"
            description="As contas de acesso ao painel aparecerão aqui."
          />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<SearchIcon className="size-5" />}
            title="Nenhum resultado encontrado"
            description={
              state.search
                ? `Não encontramos usuários para “${state.search}”.`
                : `Nenhum registro com o status escolhido.`
            }
          />
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            getRowId={(user) => user.id}
            onRowClick={(user) => router.push(`/users/${user.id}`)}
            onEdit={(user) => router.push(`/users/${user.id}`)}
            onDelete={
              canDelete
                ? async (user) => {
                    await deleteUser.mutateAsync(user.id)
                  }
                : undefined
            }
            canDelete={(user) => user.isActive !== false}
            deleteLabel="Desativar"
            deleteConfirmTitle={(user) => `Desativar usuário "${user.name}"?`}
            deleteConfirmDescription={(user) =>
              `${user.name} perde o acesso ao painel na hora. O cadastro continua na lista como Inativo e pode ser reativado depois.`
            }
            sortKey={state.sortKey}
            sortDirection={state.sortDirection}
            onSortChange={(column) => toggleSort(column.key)}
          />
        )}
      </TablePanel>

      <InviteUserDialog open={inviteOpen} onOpenChange={setInviteOpen} />
    </div>
  )
}
