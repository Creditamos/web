import { cn } from "cn"
import { SearchIcon } from "lucide-react"
import { Input } from "@/components/input"

interface SearchInputProps extends React.ComponentProps<typeof Input> {
  containerClassName?: string
}

/** Figma: Input/Search — pílula de 38 px, fundo #f5f6fa, borda #d5d5d5, lupa à esquerda. */
export function SearchInput({ containerClassName, className, ...props }: SearchInputProps) {
  return (
    <div className={cn("relative w-full max-w-[440px]", containerClassName)}>
      <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-text-secondary" />
      <Input
        type="search"
        className={cn(
          "h-[38px] rounded-[19px] border-border-default bg-bg-subtle pr-4 pl-11 text-sm text-text-primary shadow-none placeholder:text-text-placeholder focus-visible:border-brand-primary focus-visible:ring-brand-primary/20",
          className,
        )}
        {...props}
      />
    </div>
  )
}
