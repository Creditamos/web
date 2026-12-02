"use client"

import { cn } from "cn"
import { CheckIcon } from "lucide-react"
import { useEffect } from "react"

interface ToastProps {
  open: boolean
  message: string
  onClose: () => void
  /** Tempo até fechar sozinho, em ms. */
  duration?: number
  className?: string
}

/** Figma: Toast/Sucesso — fundo azul-marinho, check verde, canto superior direito. */
export function Toast({ open, message, onClose, duration = 4000, className }: ToastProps) {
  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(onClose, duration)
    return () => window.clearTimeout(timer)
  }, [open, duration, onClose])

  if (!open) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "fixed top-[82px] right-4 left-4 z-50 flex min-h-11 items-center gap-2.5 rounded-[10px] bg-brand-secondary py-2.5 pr-4 pl-3 text-sm font-semibold text-white shadow-[0_12px_32px_rgba(3,8,42,0.24)] animate-in fade-in slide-in-from-top-2 sm:left-auto sm:max-w-sm xl:top-[97px] xl:right-[52px]",
        className,
      )}
    >
      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-primary">
        <CheckIcon className="size-3 text-white" strokeWidth={3} />
      </span>
      {message}
    </div>
  )
}
