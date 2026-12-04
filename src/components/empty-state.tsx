import { cn } from "cn"
import type { ReactNode } from "react"

interface EmptyStateProps {
  icon?: ReactNode
  title: string
  description?: string
  actions?: ReactNode
  className?: string
}

/** Figma: Empty State — caixa tracejada com título e descrição centralizados. */
export function EmptyState({ icon, title, description, actions, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex min-h-[140px] flex-col items-center justify-center gap-1.5 rounded-[12px] border border-dashed border-border-default px-6 py-10 text-center",
        className,
      )}
    >
      {icon ? <div className="mb-1.5 text-text-placeholder">{icon}</div> : null}
      <p className="text-sm font-semibold text-text-primary">{title}</p>
      {description ? <p className="max-w-md text-sm text-text-secondary">{description}</p> : null}
      {actions ? <div className="mt-3">{actions}</div> : null}
    </div>
  )
}
