"use client"

import { cn } from "cn"
import { SearchIcon, XIcon } from "lucide-react"
import { useState } from "react"

import { Input } from "@/components/input"
import { type ClientLookupParams, type ClientOption, useClientLookup } from "@/features/clients"
import { useDebouncedValue } from "@/hooks/use-debounced-value.hook"

function formatCnpj(value: string): string {
  const d = value.replace(/\D/g, "")
  if (d.length !== 14) return value
  return d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5")
}

/** Texto de apoio de cada opção: CNPJ para empresas, "PF" ou "PJ" e a subclasse para os demais. */
function describe(option: ClientOption): string {
  if (option.personType === "CORPORATE" && option.documentNumber) {
    return formatCnpj(option.documentNumber)
  }
  const type = option.personType === "CORPORATE" ? "PJ" : "PF"
  return option.subclassName ? `${type} · ${option.subclassName}` : type
}

/** Valor já escolhido; na edição pode vir só com código e nome (sem tipo nem documento). */
export type ClientPickerValue = Pick<ClientOption, "id" | "name"> & Partial<ClientOption>

interface ClientPickerProps {
  id: string
  value: ClientPickerValue | null
  onChange: (client: ClientOption | null) => void
  params?: ClientLookupParams
  placeholder: string
  /** Texto quando não há nenhum cliente que atenda o filtro, sem busca digitada. */
  emptyText: string
  inputClassName?: string
  className?: string
}

/**
 * Seletor de cliente com busca no servidor (P32, P38): mostra até 20 clientes ativos e
 * filtra por nome, código ou documento. Sem seleção, o campo fica vazio.
 */
export function ClientPicker({
  id,
  value,
  onChange,
  params = {},
  placeholder,
  emptyText,
  inputClassName,
  className,
}: ClientPickerProps) {
  const [query, setQuery] = useState("")
  const debounced = useDebouncedValue(query.trim(), 300)
  const search = useClientLookup(debounced, params, value === null)
  const options = search.data ?? []

  if (value) {
    const meta = value.personType ? describe(value as ClientOption) : null
    return (
      <div
        className={cn(
          "flex h-10 items-center gap-2 rounded-[10px] border border-border-default bg-white pr-1.5 pl-3.5 text-sm",
          className,
        )}
      >
        <span className="min-w-0 flex-1 truncate text-text-primary">
          {value.code ? <span className="text-text-secondary">{value.code} · </span> : null}
          <span className="font-medium">{value.name}</span>
          {meta ? <span className="text-text-secondary"> · {meta}</span> : null}
        </span>
        <button
          type="button"
          onClick={() => onChange(null)}
          className="flex size-7 shrink-0 items-center justify-center rounded-md text-text-secondary hover:bg-bg-subtle hover:text-text-primary"
          aria-label={`Remover ${value.name}`}
        >
          <XIcon className="size-4" />
        </button>
      </div>
    )
  }

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="relative">
        <SearchIcon
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-text-placeholder"
          aria-hidden
        />
        <Input
          id={id}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          className={cn(inputClassName, "pl-10")}
          aria-controls={`${id}-results`}
        />
      </div>
      <div
        id={`${id}-results`}
        role="listbox"
        aria-label="Resultados da busca"
        className="max-h-40 overflow-y-auto rounded-[10px] border border-border-subtle bg-white"
      >
        {search.isLoading ? (
          <p className="px-3.5 py-2.5 text-sm text-text-secondary">Buscando...</p>
        ) : search.isError ? (
          <p className="px-3.5 py-2.5 text-sm text-status-rejected-fg">
            Não foi possível buscar. Tente de novo.
          </p>
        ) : options.length === 0 ? (
          <p className="px-3.5 py-2.5 text-sm text-text-secondary">
            {debounced ? "Nenhum resultado para essa busca." : emptyText}
          </p>
        ) : (
          options.map((option) => (
            <button
              key={option.id}
              type="button"
              role="option"
              aria-selected={false}
              onClick={() => {
                onChange(option)
                setQuery("")
              }}
              className="flex w-full items-center justify-between gap-3 border-b border-border-subtle px-3.5 py-2 text-left text-sm last:border-b-0 hover:bg-bg-subtle focus-visible:bg-bg-subtle focus-visible:outline-none"
            >
              <span className="min-w-0 truncate text-text-primary">
                <span className="text-text-secondary">{option.code} · </span>
                <span className="font-medium">{option.name}</span>
              </span>
              <span className="shrink-0 text-xs text-text-secondary tabular-nums">
                {describe(option)}
              </span>
            </button>
          ))
        )}
      </div>
    </div>
  )
}
