import { cn } from "cn"
import { ChevronDownIcon } from "lucide-react"
import type { ComponentProps, ReactNode } from "react"

interface NativeSelectProps extends ComponentProps<"select"> {
  children: ReactNode
}

/**
 * Select nativo com a aparência do Figma (T07–T09): seta própria no lugar da
 * do navegador e texto cinza enquanto a opção vazia ("Selecione…") está marcada.
 */
export function NativeSelect({ className, children, value, ...props }: NativeSelectProps) {
  const empty = value === "" || value === undefined
  return (
    <div className="relative w-full min-w-0">
      <select
        data-slot="native-select"
        data-empty={empty || undefined}
        value={value}
        className={cn(
          "h-9 w-full min-w-0 appearance-none rounded-md border border-input bg-background py-0 pr-9 pl-2.5 text-sm text-foreground shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 data-[empty]:text-text-placeholder dark:bg-input/30 [&>option]:text-text-primary",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDownIcon
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-text-secondary"
      />
    </div>
  )
}
