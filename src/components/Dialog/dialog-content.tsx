import type { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { XIcon } from "lucide-react"
import type * as React from "react"

import { cn } from "@/lib/utils"
import { DialogBackdrop } from "./dialog-backdrop"
import { DialogClose } from "./dialog-close"
import { DialogPopup } from "./dialog-popup"
import { DialogPortal } from "./dialog-portal"

export function DialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Popup> & { showCloseButton?: boolean }) {
  return (
    <DialogPortal>
      <DialogBackdrop />
      <DialogPopup className={cn("p-0", className)} {...props}>
        {children}
        {showCloseButton && (
          <DialogClose className="hover:cursor-pointer absolute top-6 right-6 inline-flex size-8 items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-bg-subtle hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <XIcon className="size-4" />
            <span className="sr-only">Fechar</span>
          </DialogClose>
        )}
      </DialogPopup>
    </DialogPortal>
  )
}
