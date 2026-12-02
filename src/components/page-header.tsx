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
        <div className="flex min-w-0 items-start gap-2 sm:items-center">
          <h1 className="text-2xl leading-[30px] font-bold tracking-[-0.11px] [overflow-wrap:anywhere] text-text-primary sm:truncate sm:text-[28px] sm:leading-[35px]">
            {title}
          </h1>
          {copyId ? <CopyIdButton id={copyId} className="mt-0.5 shrink-0 sm:mt-0" /> : null}
        </div>
        {description ? (
          <p className="mt-1 text-sm leading-[18px] text-text-secondary">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}
