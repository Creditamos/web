"use client"

import { cn } from "cn"
import { CheckIcon, CopyIcon } from "lucide-react"
import { useState } from "react"

interface CopyIdButtonProps {
  id: string
  className?: string
}

/** Copia o ID do registro (usado por suporte e operação). Antes ficava nas linhas das tabelas. */
export function CopyIdButton({ id, className }: CopyIdButtonProps) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(id)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      // clipboard indisponível (ex.: página sem HTTPS) — não faz nada
    }
  }

  return (
    <button
      type="button"
      onClick={() => void copy()}
      title={copied ? "ID copiado" : `Copiar ID (${id})`}
      aria-label={copied ? "ID copiado" : "Copiar ID"}
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-[6px] px-2 text-xs font-medium text-text-secondary transition-colors hover:bg-bg-subtle hover:text-text-primary",
        className,
      )}
    >
      {copied ? (
        <CheckIcon className="size-3.5 text-status-approved-fg" />
      ) : (
        <CopyIcon className="size-3.5" />
      )}
      {copied ? "Copiado" : "Copiar ID"}
    </button>
  )
}
