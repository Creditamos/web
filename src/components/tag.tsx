import { cn } from "cn"
import type { ReactNode } from "react"

interface TagProps {
  /** `neutral`: classificação, tipo, público, perfil. `alert`: "Cadastro incompleto". */
  tone?: "neutral" | "alert"
  children: ReactNode
  className?: string
}

/** Figma: tags das tabelas (ex.: "1 · Consumidor Final", "PJ e PF", "SUPER_ADMIN"). */
export function Tag({ tone = "neutral", children, className }: TagProps) {
  return (
    <span
      className={cn(
        "inline-flex h-[22px] items-center rounded-[6px] px-2 text-xs font-medium whitespace-nowrap",
        tone === "neutral"
          ? "bg-bg-subtle text-text-strong"
          : "bg-status-awaiting-bg text-status-awaiting-fg",
        className,
      )}
    >
      {children}
    </span>
  )
}
