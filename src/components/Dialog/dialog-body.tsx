import type * as React from "react"

import { cn } from "@/lib/utils"

/** Corpo do modal, entre o cabeçalho e o rodapé (Figma: padding lateral de 28 px). */
export function DialogBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-body"
      className={cn(
        "max-h-[70vh] min-h-0 flex-1 overflow-y-auto overscroll-contain px-7 py-6",
        className,
      )}
      {...props}
    />
  )
}
