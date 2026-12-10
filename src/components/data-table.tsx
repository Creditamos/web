"use client"

import { cn } from "cn"
import { ArrowDownIcon, ArrowUpIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { type ReactNode, useId, useState } from "react"
import { Button } from "@/components/button"
import { ConfirmDialog } from "@/components/confirm-dialog"
import type { SortDirection } from "@/hooks/use-client-table.hook"

export interface DataTableColumn<T> {
  key: string
  header: ReactNode
  cell: (row: T) => ReactNode
  sortValue?: (row: T) => string | number | null | undefined
  align?: "left" | "right"
  className?: string
  headerClassName?: string
  /**
   * Papel da coluna no cartão do celular e do tablet (abaixo de 1024 px, como a sidebar):
   * `title` (linha principal), `aside` (à direita do título, ex.: status), `hidden` (some) ou
   * `field` (linha "Rótulo  valor"). Sem valor: a 1ª coluna é o título, `status`/`isActive`
   * fica ao lado e o resto vira linha.
   */
  mobile?: "title" | "aside" | "field" | "hidden"
}

type MobileRole = NonNullable<DataTableColumn<unknown>["mobile"]>

function mobileRoles<T>(columns: DataTableColumn<T>[]): MobileRole[] {
  const explicitTitle = columns.some((column) => column.mobile === "title")
  const explicitAside = columns.some((column) => column.mobile === "aside")
  return columns.map((column, index) => {
    if (column.mobile) return column.mobile
    if (!explicitTitle && index === 0) return "title"
    if (!explicitAside && (column.key === "status" || column.key === "isActive")) return "aside"
    return "field"
  })
}

export type SortValueAccessor<T> = (row: T) => string | number | null | undefined

export function columnSortValues<T>(
  columns: DataTableColumn<T>[],
): Record<string, SortValueAccessor<T>> {
  const accessors: Record<string, SortValueAccessor<T>> = {}
  for (const column of columns) {
    if (column.sortValue) accessors[column.key] = column.sortValue
  }
  return accessors
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[]
  rows: T[]
  getRowId: (row: T) => string
  onRowClick?: (row: T) => void
  onEdit?: (row: T) => void
  onDelete?: (row: T) => void | Promise<void>
  canEdit?: (row: T) => boolean
  canDelete?: (row: T) => boolean
  deleteConfirmTitle?: string | ((row: T) => string)
  deleteConfirmDescription?: string | ((row: T) => string)
  /** Nome da ação de remover: "Excluir" (padrão) ou "Desativar" quando só desativa (P49). */
  deleteLabel?: string
  sortKey?: string | null
  sortDirection?: SortDirection
  onSortChange?: (column: DataTableColumn<T>) => void
  hideActions?: boolean
}

export function DataTable<T>({
  columns,
  rows,
  getRowId,
  onRowClick,
  onEdit,
  onDelete,
  canEdit,
  canDelete,
  deleteConfirmTitle,
  deleteConfirmDescription,
  deleteLabel = "Excluir",
  sortKey,
  sortDirection,
  onSortChange,
  hideActions = false,
}: DataTableProps<T>) {
  const [deletingRow, setDeletingRow] = useState<T | null>(null)
  const sortSelectId = useId()
  const roles = mobileRoles(columns)
  const sortableColumns = onSortChange ? columns.filter((column) => column.sortValue) : []
  const activeSortColumn = sortableColumns.find((column) => column.key === sortKey)

  return (
    <>
      {/* Celular e tablet: cada linha vira um cartão; a tabela rolando de lado escondia colunas como o Status. */}
      <div className="lg:hidden">
        {sortableColumns.length > 0 ? (
          <div className="mb-2 flex items-center justify-end gap-1 text-sm text-text-secondary">
            <label htmlFor={sortSelectId} className="shrink-0">
              Ordenar por
            </label>
            <select
              id={sortSelectId}
              value={activeSortColumn?.key ?? ""}
              onChange={(event) => {
                const column = sortableColumns.find((item) => item.key === event.target.value)
                if (column) onSortChange?.(column)
              }}
              className="h-9 min-w-0 rounded-md bg-transparent pr-1 font-medium text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              {activeSortColumn ? null : <option value="">Padrão</option>}
              {sortableColumns.map((column) => (
                <option key={column.key} value={column.key}>
                  {typeof column.header === "string" ? column.header : column.key}
                </option>
              ))}
            </select>
            {activeSortColumn ? (
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label={sortDirection === "asc" ? "Ordem crescente" : "Ordem decrescente"}
                title="Inverter a ordem"
                onClick={() => onSortChange?.(activeSortColumn)}
              >
                {sortDirection === "asc" ? <ArrowUpIcon /> : <ArrowDownIcon />}
              </Button>
            ) : null}
          </div>
        ) : null}
        <ul className="divide-y divide-border-subtle border-y border-border-subtle">
          {rows.map((row) => {
            const editEnabled = Boolean(onEdit) && (canEdit ? canEdit(row) : true)
            const deleteEnabled = Boolean(onDelete) && (canDelete ? canDelete(row) : true)
            const showActions = !hideActions && (editEnabled || deleteEnabled)
            const open = onRowClick ? () => onRowClick(row) : undefined
            return (
              <li
                key={getRowId(row)}
                className={cn(
                  "flex flex-col gap-2 py-3.5",
                  open && "cursor-pointer active:bg-bg-subtle/60",
                )}
                onClick={open}
                onKeyDown={
                  open
                    ? (event) => {
                        if (event.target !== event.currentTarget) return
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault()
                          open()
                        }
                      }
                    : undefined
                }
                tabIndex={open ? 0 : undefined}
                role={open ? "link" : undefined}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 text-[15px] font-semibold text-text-primary [&_*]:max-w-full">
                    {columns.map((column, index) =>
                      roles[index] === "title" ? (
                        <div key={column.key} className="min-w-0">
                          {column.cell(row)}
                        </div>
                      ) : null,
                    )}
                  </div>
                  {columns.map((column, index) =>
                    roles[index] === "aside" ? (
                      <div key={column.key} className="shrink-0">
                        {column.cell(row)}
                      </div>
                    ) : null,
                  )}
                </div>
                {roles.includes("field") ? (
                  <dl className="grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm sm:grid-cols-3 sm:gap-y-3 md:grid-cols-4">
                    {columns.map((column, index) =>
                      roles[index] === "field" ? (
                        <div key={column.key} className="contents sm:block sm:min-w-0">
                          <dt className="text-text-secondary sm:text-xs">{column.header}</dt>
                          <dd className="min-w-0 text-right text-text-primary max-sm:[&>*]:ml-auto [&>*]:max-w-full sm:mt-0.5 sm:text-left">
                            {column.cell(row)}
                          </dd>
                        </div>
                      ) : null,
                    )}
                  </dl>
                ) : null}
                {showActions ? (
                  <div className="-mb-1 flex justify-end gap-1">
                    {editEnabled ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-text-muted"
                        onClick={(event) => {
                          event.stopPropagation()
                          onEdit?.(row)
                        }}
                      >
                        <PencilIcon className="size-4" />
                        Editar
                      </Button>
                    ) : null}
                    {deleteEnabled ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-text-muted hover:bg-destructive/10 hover:text-destructive"
                        onClick={(event) => {
                          event.stopPropagation()
                          setDeletingRow(row)
                        }}
                      >
                        <Trash2Icon className="size-4" />
                        {deleteLabel}
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>
      </div>

      <div className="hidden w-full overflow-x-auto lg:block">
        <table className="w-full border-separate border-spacing-0 text-sm">
          <thead>
            {/* Figma: Table/Header — fundo #f5f6fa, 48 px, cantos arredondados */}
            <tr>
              {columns.map((column) => {
                const sortable = !!column.sortValue && !!onSortChange
                const isActive = sortKey === column.key
                return (
                  <th
                    key={column.key}
                    scope="col"
                    className={cn(
                      "h-12 bg-bg-subtle px-3 min-[1440px]:px-6 text-left align-middle text-sm font-semibold whitespace-nowrap text-text-primary first:rounded-l-[12px] last:rounded-r-[12px]",
                      column.align === "right" && "text-right",
                      column.headerClassName,
                    )}
                  >
                    {sortable ? (
                      <button
                        type="button"
                        onClick={() => onSortChange?.(column)}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-sm transition-colors hover:text-brand-secondary focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
                          column.align === "right" && "flex-row-reverse",
                        )}
                      >
                        {column.header}
                        {isActive ? (
                          sortDirection === "asc" ? (
                            <ArrowUpIcon className="size-3.5" />
                          ) : (
                            <ArrowDownIcon className="size-3.5" />
                          )
                        ) : null}
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                )
              })}
              {!hideActions && (
                <th
                  scope="col"
                  className="h-12 w-24 min-[1440px]:w-28 rounded-r-[12px] bg-bg-subtle px-3 min-[1440px]:px-6 text-right align-middle text-sm font-semibold whitespace-nowrap text-text-primary"
                >
                  Ações
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const hasEdit = Boolean(onEdit || onRowClick)
              const isEditAllowed = canEdit ? canEdit(row) : true
              const hasDelete = Boolean(onDelete)
              const isDeleteAllowed = canDelete ? canDelete(row) : true

              return (
                <tr
                  key={getRowId(row)}
                  className={cn(
                    "group/row",
                    onRowClick &&
                      "cursor-pointer transition-colors duration-200 hover:bg-bg-subtle/60",
                  )}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={cn(
                        "h-14 border-b border-border-subtle px-3 min-[1440px]:px-6 py-2 align-middle text-sm whitespace-nowrap text-text-primary",
                        column.align === "right" && "text-right",
                        column.className,
                      )}
                    >
                      {column.cell(row)}
                    </td>
                  ))}
                  {!hideActions && (
                    <td className="h-14 border-b border-border-subtle px-3 min-[1440px]:px-6 py-2 text-right align-middle whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          title={hasEdit && isEditAllowed ? "Editar" : "Edição não disponível"}
                          aria-label="Editar"
                          disabled={!hasEdit || !isEditAllowed}
                          className={cn(
                            "text-text-muted transition-colors",
                            hasEdit && isEditAllowed
                              ? "hover:text-foreground hover:bg-secondary"
                              : "opacity-30 cursor-not-allowed",
                          )}
                          onClick={(event) => {
                            event.stopPropagation()
                            if (!hasEdit || !isEditAllowed) return
                            if (onEdit) {
                              onEdit(row)
                            } else if (onRowClick) {
                              onRowClick(row)
                            }
                          }}
                        >
                          <PencilIcon className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          title={hasDelete && isDeleteAllowed ? deleteLabel : "Ação não disponível"}
                          aria-label={deleteLabel}
                          disabled={!hasDelete || !isDeleteAllowed}
                          className={cn(
                            "text-text-muted transition-colors",
                            hasDelete && isDeleteAllowed
                              ? "hover:text-destructive hover:bg-destructive/10"
                              : "opacity-30 cursor-not-allowed",
                          )}
                          onClick={(event) => {
                            event.stopPropagation()
                            if (!hasDelete || !isDeleteAllowed) return
                            setDeletingRow(row)
                          }}
                        >
                          <Trash2Icon className="size-4" />
                        </Button>
                      </div>
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {deletingRow && onDelete ? (
        <ConfirmDialog
          open={!!deletingRow}
          onOpenChange={(open) => {
            if (!open) setDeletingRow(null)
          }}
          title={
            typeof deleteConfirmTitle === "function"
              ? deleteConfirmTitle(deletingRow)
              : (deleteConfirmTitle ?? `${deleteLabel}?`)
          }
          description={
            typeof deleteConfirmDescription === "function"
              ? deleteConfirmDescription(deletingRow)
              : (deleteConfirmDescription ??
                "Tem certeza de que deseja excluir este registro? Esta ação não pode ser desfeita.")
          }
          confirmLabel={deleteLabel}
          destructive
          onConfirm={async () => {
            if (deletingRow && onDelete) {
              await onDelete(deletingRow)
              setDeletingRow(null)
            }
          }}
        />
      ) : null}
    </>
  )
}
