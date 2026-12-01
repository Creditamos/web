import { cn } from "cn"
import type { ReactNode } from "react"
import type { StatusTone } from "@/features/proposals/proposal-status"

// Figma: tokens --color-status-* (approved, awaiting, pending, review, rejected).
const TONE_STYLES: Record<StatusTone, { pill: string; dot: string }> = {
  success: { pill: "bg-status-approved-bg text-status-approved-fg", dot: "bg-status-approved-fg" },
  warning: { pill: "bg-status-awaiting-bg text-status-awaiting-fg", dot: "bg-status-awaiting-fg" },
  pending: { pill: "bg-status-pending-bg text-status-pending-fg", dot: "bg-status-pending-fg" },
  info: { pill: "bg-status-review-bg text-status-review-fg", dot: "bg-status-review-fg" },
  danger: { pill: "bg-status-rejected-bg text-status-rejected-fg", dot: "bg-status-rejected-fg" },
  muted: { pill: "bg-bg-subtle text-text-secondary", dot: "bg-text-placeholder" },
}

interface StatusBadgeProps {
  tone: StatusTone
  children: ReactNode
  className?: string
}

export function StatusBadge({ tone, children, className }: StatusBadgeProps) {
  const styles = TONE_STYLES[tone]
  return (
    <span
      className={cn(
        "inline-flex h-[22px] items-center gap-1.5 rounded-[6px] px-2 text-xs font-medium whitespace-nowrap",
        styles.pill,
        className,
      )}
    >
      <span className={cn("size-1.5 shrink-0 rounded-full", styles.dot)} />
      {children}
    </span>
  )
}
