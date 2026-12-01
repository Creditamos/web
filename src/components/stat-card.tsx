import { TrendingUpIcon } from "lucide-react"
import type { ReactNode } from "react"

interface StatCardProps {
  label: string
  value: ReactNode
  hint?: string
  /** Mostra o ícone de tendência (↗ verde) antes do texto de apoio. */
  trend?: boolean
}

/** Figma: Card de indicador (240×144). */
export function StatCard({ label, value, hint, trend = false }: StatCardProps) {
  return (
    <div className="flex h-36 flex-col rounded-[14px] border border-border-default bg-white px-4 pt-[15px] pb-4 shadow-[0_4px_12px_rgba(0,0,0,0.04)]">
      <p className="text-sm leading-[18px] font-medium text-text-muted">{label}</p>
      <p className="mt-[19px] text-[25px] leading-none font-bold tracking-[0.9px] text-text-primary tabular-nums">
        {value}
      </p>
      {hint ? (
        <p className="mt-auto flex items-center gap-2 text-sm leading-[18px] font-medium text-text-muted">
          {trend ? <TrendingUpIcon className="size-4 text-brand-primary" /> : null}
          {hint}
        </p>
      ) : null}
    </div>
  )
}
