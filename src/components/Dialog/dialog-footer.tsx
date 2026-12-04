import type * as React from "react"

import { cn } from "@/lib/utils"

export function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex shrink-0 flex-col-reverse gap-3 border-t border-border-subtle px-7 pt-4 pb-5 sm:flex-row sm:justify-end [&_[data-slot=button]]:h-10",
        className,
      )}
      {...props}
    />
  )
}
