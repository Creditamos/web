"use client"

import { cn } from "cn"
import { SearchIcon, XIcon } from "lucide-react"
import { useState } from "react"

import { Input } from "@/components/input"
import { type CompanyOption, useCompanySearch } from "@/features/clients"
import { useDebouncedValue } from "@/hooks/use-debounced-value.hook"

function formatCnpj(value: string): string {
  const d = value.replace(/\D/g, "")
  if (d.length !== 14) return value
  return d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5")
}

interface CompanyPickerProps {
  id: string
  value: CompanyOption | null
  onChange: (company: CompanyOption | null) => void
  inputClassName?: string
}

/**
 * Seletor de Empresa com busca no servidor (P32). Mostra até 20 empresas ativas e filtra
 * por nome ou CNPJ; sem seleção, o cliente é cadastrado sem empresa vinculada.
 */
export function CompanyPicker({ id, value, onChange, inputClassName }: CompanyPickerProps) {
  const [query, setQuery] = useState("")
  const debounced = useDebouncedValue(query.trim(), 300)
  const search = useCompanySearch(debounced, value === null)
  const companies = search.data ?? []

  if (value) {
    return (
      <div className="flex h-10 items-center gap-2 rounded-[10px] border border-border-default bg-white pr-1.5 pl-3.5 text-sm">
        <span className="min-w-0 flex-1 truncate text-text-primary">
          <span className="font-medium">{value.name}</span>
          <span className="text-text-secondary"> · {formatCnpj(value.documentNumber)}</span>
        </span>
        <button
          type="button"
          onClick={() => onChange(null)}
          className="flex size-7 shrink-0 items-center justify-center rounded-md text-text-secondary hover:bg-bg-subtle hover:text-text-primary"
          aria-label={`Remover a empresa ${value.name}`}
        >
          <XIcon className="size-4" />
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative">
        <SearchIcon
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-text-placeholder"
          aria-hidden
        />
        <Input
          id={id}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar empresa por nome ou CNPJ"
          autoComplete="off"
          className={cn(inputClassName, "pl-10")}
          aria-controls={`${id}-results`}
        />
      </div>
      <div
        id={`${id}-results`}
        role="listbox"
        aria-label="Empresas encontradas"
        className="max-h-40 overflow-y-auto rounded-[10px] border border-border-subtle bg-white"
      >
        {search.isLoading ? (
          <p className="px-3.5 py-2.5 text-sm text-text-secondary">Buscando...</p>
        ) : search.isError ? (
          <p className="px-3.5 py-2.5 text-sm text-status-rejected-fg">
            Não foi possível buscar as empresas. Tente de novo.
          </p>
        ) : companies.length === 0 ? (
          <p className="px-3.5 py-2.5 text-sm text-text-secondary">
            {debounced ? "Nenhuma empresa encontrada." : "Nenhuma empresa ativa cadastrada."}
          </p>
        ) : (
          companies.map((company) => (
            <button
              key={company.id}
              type="button"
              role="option"
              aria-selected={false}
              onClick={() => {
                onChange(company)
                setQuery("")
              }}
              className="flex w-full items-center justify-between gap-3 border-b border-border-subtle px-3.5 py-2 text-left text-sm last:border-b-0 hover:bg-bg-subtle focus-visible:bg-bg-subtle focus-visible:outline-none"
            >
              <span className="min-w-0 truncate font-medium text-text-primary">{company.name}</span>
              <span className="shrink-0 text-xs text-text-secondary tabular-nums">
                {formatCnpj(company.documentNumber)}
              </span>
            </button>
          ))
        )}
      </div>
    </div>
  )
}
