"use client"

import { cn } from "cn"
import { CheckIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { Button } from "@/components/button"
import { Dialog } from "@/components/Dialog"
import { FormField } from "@/components/form-field"
import { Input } from "@/components/input"
import type { ClassificationSubmitValues } from "@/features/clients"

type PersonType = "INDIVIDUAL" | "CORPORATE"

const PERSON_TYPES: { value: PersonType; label: string }[] = [
  { value: "INDIVIDUAL", label: "Pessoa física" },
  { value: "CORPORATE", label: "Pessoa jurídica" },
]

export interface ClassificationDialogInitial {
  code?: string
  name?: string
  allowedPersonTypes?: PersonType[]
}

interface ClassificationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  submitLabel: string
  /** Classes e subclasses dizem se valem para PF, PJ ou ambos; grupos não. */
  allowsPersonTypes?: boolean
  codePlaceholder?: string
  namePlaceholder?: string
  initial?: ClassificationDialogInitial
  onSubmit: (values: ClassificationSubmitValues) => Promise<unknown>
}

/** P28: criar e editar classes, subclasses, grupos e subgrupos em modal. */
export function ClassificationDialog({
  open,
  onOpenChange,
  title,
  description,
  submitLabel,
  allowsPersonTypes = false,
  codePlaceholder = "Ex.: 1",
  namePlaceholder = "Ex.: Servidor público",
  initial,
  onSubmit,
}: ClassificationDialogProps) {
  const [code, setCode] = useState("")
  const [name, setName] = useState("")
  const [personTypes, setPersonTypes] = useState<PersonType[]>(["INDIVIDUAL", "CORPORATE"])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Cada abertura começa dos valores do item (ou vazia, ao criar).
  useEffect(() => {
    if (!open) return
    setCode(initial?.code ?? "")
    setName(initial?.name ?? "")
    setPersonTypes(initial?.allowedPersonTypes ?? ["INDIVIDUAL", "CORPORATE"])
    setError(null)
  }, [open, initial])

  const togglePersonType = (value: PersonType) =>
    setPersonTypes((prev) =>
      prev.includes(value) ? prev.filter((p) => p !== value) : [...prev, value],
    )

  const handleSubmit = async (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (allowsPersonTypes && personTypes.length === 0) {
      setError("Marque pelo menos um tipo de cliente.")
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await onSubmit({
        code: code.trim(),
        name: name.trim(),
        ...(allowsPersonTypes ? { allowed_person_types: personTypes } : {}),
      })
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao salvar.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Content className="max-w-lg">
        <form onSubmit={handleSubmit}>
          <Dialog.Header>
            <Dialog.Title>{title}</Dialog.Title>
            {description ? <Dialog.Description>{description}</Dialog.Description> : null}
          </Dialog.Header>
          <Dialog.Body className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[8rem_1fr]">
              <FormField htmlFor="classification-code" label="Código">
                <Input
                  id="classification-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                  maxLength={20}
                  placeholder={codePlaceholder}
                  autoFocus
                />
              </FormField>
              <FormField htmlFor="classification-name" label="Nome">
                <Input
                  id="classification-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  maxLength={100}
                  placeholder={namePlaceholder}
                />
              </FormField>
            </div>

            {allowsPersonTypes ? (
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium text-text-primary">Vale para</legend>
                <div className="flex flex-wrap gap-2">
                  {PERSON_TYPES.map(({ value, label }) => {
                    const selected = personTypes.includes(value)
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => togglePersonType(value)}
                        className={cn(
                          "inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                          selected
                            ? "border-brand-primary bg-status-approved-bg text-text-primary"
                            : "border-border-default text-text-secondary hover:bg-bg-subtle hover:text-text-primary",
                        )}
                      >
                        {selected ? (
                          <CheckIcon className="size-3.5 text-status-approved-fg" />
                        ) : null}
                        {label}
                      </button>
                    )
                  })}
                </div>
              </fieldset>
            ) : null}

            {error ? (
              <p role="alert" className="text-sm text-status-rejected-fg">
                {error}
              </p>
            ) : null}
          </Dialog.Body>
          <Dialog.Footer>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Salvando..." : submitLabel}
            </Button>
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog>
  )
}
