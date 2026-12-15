"use client"

import { cn } from "cn"
import { ALL_AREA_CODES, BRAZIL_AREA_CODES } from "@/lib/area-codes"

interface AreaCodePickerProps {
  value: ReadonlySet<string>
  onChange: (next: Set<string>) => void
  disabled?: boolean
}

/**
 * F06: todos os DDDs do Brasil, agrupados por estado. Dá para marcar um a um,
 * o estado inteiro ou todos de uma vez.
 */
export function AreaCodePicker({ value, onChange, disabled = false }: AreaCodePickerProps) {
  const allSelected = value.size === ALL_AREA_CODES.length

  const setCodes = (codes: readonly string[], checked: boolean) => {
    const next = new Set(value)
    for (const code of codes) {
      if (checked) next.add(code)
      else next.delete(code)
    }
    onChange(next)
  }

  return (
    <fieldset className="flex flex-col gap-3" disabled={disabled}>
      <legend className="sr-only">DDDs que o operador atende</legend>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-text-secondary">
          {value.size} de {ALL_AREA_CODES.length} DDDs marcados
        </p>
        <div className="flex gap-3 text-sm">
          <button
            type="button"
            className="cursor-pointer font-medium text-brand-primary hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            disabled={disabled || allSelected}
            onClick={() => setCodes(ALL_AREA_CODES, true)}
          >
            Marcar todos
          </button>
          <button
            type="button"
            className="cursor-pointer font-medium text-text-secondary hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            disabled={disabled || value.size === 0}
            onClick={() => onChange(new Set())}
          >
            Desmarcar todos
          </button>
        </div>
      </div>

      <div className="grid items-start gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {BRAZIL_AREA_CODES.map((group) => {
          const picked = group.codes.filter((code) => value.has(code)).length
          const whole = picked === group.codes.length
          return (
            <div
              key={group.state}
              className="flex items-start gap-3 rounded-[10px] border border-border-default px-3 py-2.5"
            >
              <label className="flex w-14 shrink-0 cursor-pointer items-center gap-2 pt-0.5 text-sm font-semibold text-text-primary">
                <input
                  type="checkbox"
                  aria-label={`Marcar estado ${group.state}`}
                  className="size-4 accent-[var(--color-brand-primary)]"
                  checked={whole}
                  ref={(input) => {
                    if (input) input.indeterminate = picked > 0 && !whole
                  }}
                  onChange={(event) => setCodes(group.codes, event.target.checked)}
                />
                {group.state}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {group.codes.map((code) => {
                  const checked = value.has(code)
                  return (
                    <label
                      key={code}
                      className={cn(
                        "cursor-pointer rounded-full border px-2.5 py-0.5 text-sm tabular-nums transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-primary/40",
                        checked
                          ? "border-brand-primary bg-brand-primary/10 text-text-primary"
                          : "border-border-default text-text-secondary hover:border-brand-primary/60",
                      )}
                    >
                      <input
                        type="checkbox"
                        aria-label={`DDD ${code}`}
                        className="sr-only"
                        checked={checked}
                        onChange={(event) => setCodes([code], event.target.checked)}
                      />
                      {code}
                    </label>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </fieldset>
  )
}
