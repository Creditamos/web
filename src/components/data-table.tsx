"use client"

import { cn } from "cn"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react"
import { type ReactNode, useState } from "react"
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
  sortKey,
  sortDirection,
  onSortChange,
  hideActions = false,
}: DataTableProps<T>) {
  const [deletingRow, setDeletingRow] = useState<T | null>(null)

  return (
    <>
      <div className="w-full overflow-x-auto">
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
                      "h-12 bg-bg-subtle px-6 text-left align-middle text-sm font-semibold whitespace-nowrap text-text-primary first:rounded-l-[12px] last:rounded-r-[12px]",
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
                  className="h-12 w-28 rounded-r-[12px] bg-bg-subtle px-6 text-right align-middle text-sm font-semibold whitespace-nowrap text-text-primary"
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
                    onRowClick && "cursor-pointer transition-colors duration-200 hover:bg-bg-subtle/60",
                  )}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={cn(
                        "h-14 border-b border-border-subtle px-6 py-2 align-middle text-sm whitespace-nowrap text-text-primary",
                        column.align === "right" && "text-right",
                        column.className,
                      )}
                    >
                      {column.cell(row)}
                    </td>
                  ))}
                  {!hideActions && (
                    <td className="h-14 border-b border-border-subtle px-6 py-2 text-right align-middle whitespace-nowrap">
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
                          title={
                            hasDelete && isDeleteAllowed ? "Excluir" : "Exclusão não disponível"
                          }
                          aria-label="Excluir"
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
              : (deleteConfirmTitle ?? "Confirmar exclusão?")
          }
          description={
            typeof deleteConfirmDescription === "function"
              ? deleteConfirmDescription(deletingRow)
              : (deleteConfirmDescription ??
                "Tem certeza de que deseja excluir este registro? Esta ação não pode ser desfeita.")
          }
          confirmLabel="Excluir"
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
