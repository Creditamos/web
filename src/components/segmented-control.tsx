"use client"

import { cn } from "cn"

export interface SegmentOption<Value extends string> {
  value: Value
  label: string
}

interface SegmentedControlProps<Value extends string> {
  options: Array<SegmentOption<Value>>
  value: Value
  onValueChange: (value: Value) => void
  disabled?: boolean
  "aria-label"?: string
  className?: string
  buttonClassName?: string
}

/** Figma: Filtro / Situação — Todos · Ativos · Inativos. */
export function SegmentedControl<Value extends string>({
  options,
  value,
  onValueChange,
  disabled = false,
  className,
  buttonClassName,
  ...props
}: SegmentedControlProps<Value>) {
  return (
    <fieldset
      className={cn(
        "m-0 inline-grid h-[38px] min-w-0 border-0 auto-cols-max grid-flow-col gap-0.5 rounded-[10px] bg-bg-subtle p-1",
        disabled && "opacity-60",
        className,
      )}
      {...props}
    >
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            disabled={disabled}
            aria-pressed={selected}
            onClick={() => onValueChange(option.value)}
            className={cn(
              "h-[30px] rounded-[8px] px-3 text-sm font-medium whitespace-nowrap transition-colors outline-none select-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none",
              selected
                ? "bg-white font-semibold text-text-primary shadow-[0_1px_3px_rgba(3,8,42,0.12)]"
                : "text-text-secondary hover:text-text-primary",
              buttonClassName,
            )}
          >
            {option.label}
          </button>
        )
      })}
    </fieldset>
  )
}
