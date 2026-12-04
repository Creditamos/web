import { cn } from "cn"
import type { ReactNode } from "react"

interface TagProps {
  /** `neutral`: classificação, tipo, público, perfil. `alert`: "Cadastro incompleto". */
  tone?: "neutral" | "alert"
  children: ReactNode
  className?: string
  /** Dica nativa ao passar o mouse (ex.: o que falta no cadastro). */
  title?: string
}

/** Figma: tags das tabelas (ex.: "1 · Consumidor Final", "PJ e PF", "SUPER_ADMIN"). */
export function Tag({ tone = "neutral", children, className, title }: TagProps) {
  return (
    <span
      title={title}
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
