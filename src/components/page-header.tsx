import { cn } from "cn"
import type { ReactNode } from "react"
import { CopyIdButton } from "@/components/copy-id-button"

interface PageHeaderProps {
  title: ReactNode
  description?: string
  breadcrumb?: ReactNode
  actions?: ReactNode
  /** Mostra o botão "Copiar ID" ao lado do título (telas de detalhe). */
  copyId?: string
  className?: string
}

/** Figma: Cabeçalho de página — título H1 (Bold 28), subtítulo e ação primária à direita. */
export function PageHeader({
  title,
  description,
  breadcrumb,
  actions,
  copyId,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <div className="min-w-0">
        {breadcrumb ? <div>{breadcrumb}</div> : null}
        <div className="flex min-w-0 items-center gap-2">
          <h1 className="truncate text-[28px] leading-[35px] font-bold tracking-[-0.11px] text-text-primary">
            {title}
          </h1>
          {copyId ? <CopyIdButton id={copyId} className="shrink-0" /> : null}
        </div>
        {description ? (
          <p className="mt-1 text-sm leading-[18px] text-text-secondary">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  )
}
