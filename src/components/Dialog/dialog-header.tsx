import type * as React from "react"

import { cn } from "@/lib/utils"

export function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn(
        "flex shrink-0 flex-col gap-1 border-b border-border-subtle px-7 pt-6 pb-5 pr-14 text-left",
        className,
      )}
      {...props}
    />
  )
}
