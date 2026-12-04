import { cn } from "cn"
import type { ReactNode } from "react"

interface AlertProps {
  tone: "success" | "warning"
  title: string
  children?: ReactNode
  className?: string
}

const TONES = {
  success: "bg-status-approved-bg [&>p:first-child]:text-status-approved-fg",
  warning: "bg-status-awaiting-bg [&>p:first-child]:text-status-awaiting-fg",
}

/** Figma: alertas inline do modal Nova proposta ("Cliente encontrado" / "não encontrado"). */
export function Alert({ tone, title, children, className }: AlertProps) {
  return (
    <div role="status" className={cn("rounded-[10px] px-3.5 py-3", TONES[tone], className)}>
      <p className="text-sm font-semibold">{title}</p>
      {children ? <p className="mt-0.5 text-sm text-text-primary">{children}</p> : null}
    </div>
  )
}
