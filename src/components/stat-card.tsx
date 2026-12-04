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
    <div className="flex min-h-32 flex-col rounded-[14px] border border-border-default bg-white px-3.5 pt-3.5 pb-3.5 shadow-[0_4px_12px_rgba(0,0,0,0.04)] sm:h-36 sm:px-4 sm:pt-[15px] sm:pb-4">
      <p className="text-sm leading-[18px] font-medium text-text-muted">{label}</p>
      <p className="mt-3 text-xl leading-tight font-bold tracking-[0.5px] text-text-primary tabular-nums [overflow-wrap:anywhere] sm:mt-[19px] sm:text-[25px] sm:leading-none sm:tracking-[0.9px]">
        {value}
      </p>
      {hint ? (
        <p className="mt-auto flex items-start gap-1.5 pt-2 text-xs leading-4 font-medium text-text-muted sm:items-center sm:gap-2 sm:text-sm sm:leading-[18px]">
          {trend ? <TrendingUpIcon className="size-4 shrink-0 text-brand-primary" /> : null}
          {hint}
        </p>
      ) : null}
    </div>
  )
}
