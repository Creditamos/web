"use client"

import { cn } from "cn"
import { CheckIcon } from "lucide-react"
import type { Role } from "@/features/roles"

interface RolePickerProps {
  roles: Role[] | undefined
  selected: string[]
  onToggle: (roleId: string) => void
  /** Bloqueia todos (ex.: não é permitido alterar os próprios perfis). */
  locked?: boolean
}

/** Perfis de acesso como chips marcáveis (formulário de usuário e convite). */
export function RolePicker({ roles, selected, onToggle, locked = false }: RolePickerProps) {
  if (!roles || roles.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhum perfil disponível.</p>
  }
  return (
    <div className="flex flex-wrap gap-2">
      {roles.map((role) => {
        const isSelected = selected.includes(role.id)
        return (
          <button
            key={role.id}
            type="button"
            disabled={locked || !role.isActive}
            aria-pressed={isSelected}
            onClick={() => onToggle(role.id)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md border px-3 font-mono text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50",
              isSelected
                ? "border-border bg-muted text-foreground"
                : "border-border/60 text-muted-foreground hover:bg-muted/50 hover:text-foreground",
            )}
          >
            {isSelected ? <CheckIcon className="size-3.5 text-success" /> : null}
            {role.name}
            {!role.isActive ? <span className="opacity-70">(inativo)</span> : null}
          </button>
        )
      })}
    </div>
  )
}
