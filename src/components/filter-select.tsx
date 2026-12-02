"use client"

import { cn } from "cn"
import { ChevronDownIcon } from "lucide-react"

export interface FilterOption {
  value: string
  label: string
}

interface FilterSelectProps {
  /** Nome do campo, mostrado antes do valor: "Status: Todos". */
  label: string
  value: string
  options: FilterOption[]
  onValueChange: (value: string) => void
  /** Rótulo da opção vazia (sem filtro). */
  allLabel?: string
  className?: string
}

/**
 * Figma: Filtro / Status, Filtro / Produto, Filtro / Fornecedor — botão de 40 px no formato
 * "Campo: Valor" com chevron. Um `<select>` nativo transparente fica por cima, para manter
 * o teclado e o leitor de tela funcionando.
 */
export function FilterSelect({
  label,
  value,
  options,
  onValueChange,
  allLabel = "Todos",
  className,
}: FilterSelectProps) {
  // Um valor fora da lista (link antigo, opção removida) aparece como está, nunca como "Todos".
  const current = value
    ? (options.find((option) => option.value === value)?.label ?? value)
    : allLabel

  return (
    <div
      className={cn(
        "relative inline-flex h-10 shrink-0 items-center gap-2 rounded-[10px] border border-border-default bg-white pr-3 pl-3.5 text-sm text-text-primary focus-within:border-brand-primary",
        className,
      )}
    >
      <span className="whitespace-nowrap">
        {label}: <span className="font-medium">{current}</span>
      </span>
      <ChevronDownIcon className="size-4 text-text-secondary" aria-hidden />
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        <option value="">{allLabel}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}
