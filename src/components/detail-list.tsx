import { cn } from "cn"
import type { ReactNode } from "react"

export interface DetailItem {
  label: string
  value: ReactNode
}

interface DetailListProps {
  items: DetailItem[]
  className?: string
}

export function DetailList({ items, className }: DetailListProps) {
  return (
    <dl className={cn("divide-y divide-border", className)}>
      {items.map((item) => (
        <div
          key={item.label}
          className="flex flex-wrap items-start justify-between gap-x-4 gap-y-0.5 py-2.5"
        >
          <dt className="shrink-0 whitespace-nowrap text-sm text-muted-foreground">{item.label}</dt>
          <dd className="ml-auto min-w-0 text-right text-sm font-medium text-foreground [overflow-wrap:anywhere]">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}
