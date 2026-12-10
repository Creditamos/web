"use client"

import { Button } from "@/components/button"

interface ReactivateSectionProps {
  /** Ex.: "Reativar o usuário devolve o acesso ao painel." */
  description: string
  /** Ex.: "Reativar usuário". */
  label: string
  pending?: boolean
  onReactivate: () => void
}

/** P49: conteúdo da "Zona de perigo" quando o cadastro está inativo. */
export function ReactivateSection({
  description,
  label,
  pending,
  onReactivate,
}: ReactivateSectionProps) {
  return (
    <>
      <p className="mb-4 text-sm text-muted-foreground">{description}</p>
      <Button variant="default" disabled={pending} onClick={onReactivate}>
        {pending ? "Reativando..." : label}
      </Button>
    </>
  )
}
