import { cn } from "cn"
import type { ReactNode } from "react"

interface TablePanelProps {
  toolbar?: ReactNode
  footer?: ReactNode
  children: ReactNode
  className?: string
}

/** Figma: Card de tabela — fundo branco, cantos de 14 px, sombra leve, padding de 27 px. */
export function TablePanel({ toolbar, footer, children, className }: TablePanelProps) {
  return (
    <section
      data-slot="table-panel"
      className={cn(
        "rounded-[14px] bg-white px-4 pt-4 pb-3 shadow-[0_6px_24px_rgba(3,8,42,0.06)] sm:px-[27px] sm:pt-6 sm:pb-4",
        className,
      )}
    >
      {toolbar ? <div className="mb-4 flex flex-wrap items-center gap-3">{toolbar}</div> : null}
      {children}
      {footer ? <div className="pt-4">{footer}</div> : null}
    </section>
  )
}
