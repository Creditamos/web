"use client"

import { cn } from "cn"
import { CheckIcon } from "lucide-react"
import { useMemo, useState } from "react"
import { Button } from "@/components/button"
import { ErrorNote } from "@/components/error-note"
import { FormField } from "@/components/form-field"
import { Input } from "@/components/input"
import type { Scope } from "@/features/roles"
import { useScopes } from "@/features/roles"

export interface RoleFormInitialValues {
  name?: string
  description?: string | null
  scope_ids?: string[]
}

export interface RoleSubmitValues {
  name: string
  description?: string
  scope_ids?: string[]
}

interface RoleFormProps {
  initialValues?: RoleFormInitialValues
  submitLabel: string
  submitting?: boolean
  error?: string | null
  /** Bloqueia a edição de scopes (roles protegidas, ex.: SUPER_ADMIN). */
  scopesLocked?: boolean
  onSubmit: (values: RoleSubmitValues) => Promise<void> | void
}

// P12: permissões em português, na ordem do menu. O nome técnico (`clients:read`) fica no title.
const RESOURCE_LABELS: Record<string, string> = {
  proposals: "Propostas",
  clients: "Clientes",
  products: "Produtos",
  suppliers: "Fornecedores",
  operators: "Operadores",
  users: "Usuários",
  roles: "Perfis",
  leads: "Contatos",
  whatsapp: "WhatsApp",
}
const RESOURCE_ORDER = Object.keys(RESOURCE_LABELS)
const ACTION_LABELS: Record<string, string> = {
  read: "Ver",
  create: "Criar",
  update: "Editar",
  delete: "Excluir",
  approve: "Aprovar",
  reject: "Recusar",
  manage: "Gerenciar",
  release: "Liberar indicação",
}
const ACTION_ORDER = Object.keys(ACTION_LABELS)

function orderOf(order: string[], key: string): number {
  const index = order.indexOf(key)
  return index === -1 ? order.length : index
}

function actionOf(scopeName: string): string {
  return scopeName.slice(scopeName.indexOf(":") + 1)
}

function resourceOf(scopeName: string): string {
  const index = scopeName.indexOf(":")
  return index === -1 ? scopeName : scopeName.slice(0, index)
}

export function RoleForm({
  initialValues,
  submitLabel,
  submitting = false,
  error = null,
  scopesLocked = false,
  onSubmit,
}: RoleFormProps) {
  const { data: scopes } = useScopes()

  const [name, setName] = useState(initialValues?.name ?? "")
  const [description, setDescription] = useState(initialValues?.description ?? "")
  const [selectedScopeIds, setSelectedScopeIds] = useState<string[]>(initialValues?.scope_ids ?? [])

  const groupedScopes = useMemo(() => {
    const groups = new Map<string, Scope[]>()
    for (const scope of scopes ?? []) {
      const resource = resourceOf(scope.name)
      const current = groups.get(resource) ?? []
      current.push(scope)
      groups.set(resource, current)
    }
    for (const list of groups.values()) {
      list.sort(
        (a, b) => orderOf(ACTION_ORDER, actionOf(a.name)) - orderOf(ACTION_ORDER, actionOf(b.name)),
      )
    }
    return [...groups.entries()].sort(
      ([a], [b]) => orderOf(RESOURCE_ORDER, a) - orderOf(RESOURCE_ORDER, b) || a.localeCompare(b),
    )
  }, [scopes])

  const toggleScope = (scopeId: string) => {
    setSelectedScopeIds((prev) =>
      prev.includes(scopeId) ? prev.filter((id) => id !== scopeId) : [...prev, scopeId],
    )
  }

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault()
    void onSubmit({
      name,
      ...(description.trim() ? { description: description.trim() } : {}),
      scope_ids: selectedScopeIds,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-foreground">Identificação</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField htmlFor="role-name" label="Nome">
            <Input
              id="role-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={50}
              disabled={scopesLocked}
              placeholder="SUPORTE"
              className="font-mono"
            />
          </FormField>

          <FormField htmlFor="role-description" label="Descrição" optional>
            <Input
              id="role-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={255}
              placeholder="Suporte ao painel administrativo"
            />
          </FormField>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Permissões</h2>
          <p className="text-xs text-muted-foreground">
            Marque o que este perfil pode fazer em cada área. Os usuários com este perfil recebem
            todas as permissões marcadas.
          </p>
        </div>

        {groupedScopes.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma permissão disponível.</p>
        ) : (
          <div className="divide-y divide-border rounded-lg border border-border">
            {groupedScopes.map(([resource, resourceScopes]) => (
              <div
                key={resource}
                className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-4"
              >
                <h3 className="text-sm font-medium text-text-primary sm:w-32 sm:shrink-0">
                  {RESOURCE_LABELS[resource] ?? resource}
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {resourceScopes.map((scope) => {
                    const selected = selectedScopeIds.includes(scope.id)
                    const action = actionOf(scope.name)
                    return (
                      <button
                        key={scope.id}
                        type="button"
                        disabled={scopesLocked}
                        aria-pressed={selected}
                        onClick={() => toggleScope(scope.id)}
                        title={scope.description ?? scope.name}
                        className={cn(
                          "inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-60",
                          selected
                            ? "border-brand-primary bg-status-approved-bg text-text-primary"
                            : "border-border-default text-text-secondary hover:bg-bg-subtle hover:text-text-primary",
                        )}
                      >
                        {selected ? (
                          <CheckIcon className="size-3.5 text-status-approved-fg" />
                        ) : null}
                        {ACTION_LABELS[action] ?? action}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {scopesLocked ? (
        <p className="rounded-md border border-warning/25 bg-warning/5 px-3 py-2.5 text-sm text-warning">
          Perfil protegido: nome e permissões não podem ser alterados para não comprometer o acesso
          administrativo.
        </p>
      ) : null}

      {error ? <ErrorNote className="m-0">{error}</ErrorNote> : null}

      <div className="sticky bottom-0 z-10 -mx-4 flex border-t border-border bg-white px-4 py-3 sm:static sm:mx-0 sm:justify-end sm:bg-transparent sm:px-0 sm:pt-4 sm:pb-0 max-sm:[&>button]:h-11 max-sm:[&>button]:w-full">
        <Button type="submit" disabled={submitting}>
          {submitting ? "Salvando..." : submitLabel}
        </Button>
      </div>
    </form>
  )
}
