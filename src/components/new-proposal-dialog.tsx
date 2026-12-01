"use client"

import { isAxiosError } from "axios"
import { useRouter } from "next/navigation"
import { type ReactNode, useEffect, useMemo, useState } from "react"

import { Alert } from "@/components/alert"
import { Button } from "@/components/button"
import { Dialog } from "@/components/Dialog"
import { ErrorNote } from "@/components/error-note"
import { Input } from "@/components/input"
import { NativeSelect } from "@/components/select-native"
import {
  useClientByDocument,
  useClientClassifications,
  useClients,
  useCreateClient,
  useUpdateClient,
} from "@/features/clients"
import { useOperators } from "@/features/operators"
import { useProducts } from "@/features/products"
import { useCreateProposal } from "@/features/proposals"

// ---------- máscaras ----------

function digits(value: string): string {
  return value.replace(/\D/g, "")
}

function maskDocumentInput(value: string): string {
  const d = digits(value).slice(0, 14)
  if (d.length <= 11) {
    return d
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2")
  }
  return d
    .replace(/(\d{2})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1/$2")
    .replace(/(\d{4})(\d{1,2})$/, "$1-$2")
}

function maskPhoneInput(value: string): string {
  const d = digits(value)
    .replace(/^55(?=\d{10,11}$)/, "")
    .slice(0, 11)
  if (d.length <= 2) return d ? `(${d}` : ""
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

function maskCurrencyInput(value: string): string {
  const cents = Number(digits(value) || "0")
  if (!cents) return ""
  return `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function parseCurrency(value: string): number {
  return Number(digits(value) || "0") / 100
}

// ---------- campos ----------

function Field({
  label,
  optional,
  hint,
  htmlFor,
  children,
}: {
  label: string
  optional?: boolean
  hint?: string
  htmlFor: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-text-primary">
        {label}
        {optional ? (
          <span className="ml-1 font-normal text-text-placeholder">(opcional)</span>
        ) : null}
      </label>
      {children}
      {hint ? <p className="text-xs text-text-secondary">{hint}</p> : null}
    </div>
  )
}

const inputClass =
  "h-10 rounded-[10px] border-border-default bg-white px-3.5 text-sm text-text-primary shadow-none placeholder:text-text-placeholder focus-visible:border-brand-primary focus-visible:ring-brand-primary/20"

// ---------- modal ----------

type LookupState = "idle" | "found" | "not-found"

interface NewProposalDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Figma: Modal/Nova proposta — Inicial (T07), Cliente encontrado (T08), Não encontrado (T09). */
export function NewProposalDialog({ open, onOpenChange }: NewProposalDialogProps) {
  const router = useRouter()
  const createProposal = useCreateProposal()
  const createClient = useCreateClient()
  const updateClient = useUpdateClient()
  const { data: products } = useProducts()
  const { data: operators } = useOperators(true)

  const [documentValue, setDocumentValue] = useState("")
  const [lookupDoc, setLookupDoc] = useState("")
  const lookup = useClientByDocument(lookupDoc)

  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [expanded, setExpanded] = useState(false)
  const [headquartersId, setHeadquartersId] = useState("")
  const [classId, setClassId] = useState("")
  const [subclassId, setSubclassId] = useState("")

  const [productId, setProductId] = useState("")
  const [operatorId, setOperatorId] = useState("")
  const [amount, setAmount] = useState("")
  const [acceptedTerm, setAcceptedTerm] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const docDigits = digits(documentValue)
  const personType = docDigits.length === 14 ? "CORPORATE" : "INDIVIDUAL"

  const lookupNotFound =
    lookup.isError && isAxiosError(lookup.error) && lookup.error.response?.status === 404
  const lookupFailed = lookup.isError && !lookupNotFound
  const lookupState: LookupState = !lookupDoc
    ? "idle"
    : lookup.data
      ? "found"
      : lookupNotFound
        ? "not-found"
        : "idle"
  const client = lookupState === "found" ? lookup.data : undefined

  // Carregados só quando o cliente não existe e os dados extras são abertos.
  const needsExtras = lookupState === "not-found" && expanded
  const { data: classifications } = useClientClassifications()
  const { data: allClients } = useClients()
  const companies = useMemo(
    () =>
      needsExtras
        ? (allClients ?? []).filter((c) => c.personType === "CORPORATE" && c.isActive)
        : [],
    [needsExtras, allClients],
  )
  const classes = (classifications?.classes ?? []).filter((c) =>
    c.allowedPersonTypes.includes(personType),
  )
  const subclasses = classes.find((c) => c.id === classId)?.subclasses ?? []

  // Preenche nome e WhatsApp quando o cliente é encontrado (T08).
  useEffect(() => {
    if (client) {
      setName(client.name)
      setPhone(maskPhoneInput(client.phone ?? ""))
    }
  }, [client])

  // Limpa tudo ao fechar.
  useEffect(() => {
    if (open) return
    setDocumentValue("")
    setLookupDoc("")
    setName("")
    setPhone("")
    setExpanded(false)
    setHeadquartersId("")
    setClassId("")
    setSubclassId("")
    setProductId("")
    setOperatorId("")
    setAmount("")
    setAcceptedTerm(false)
    setError(null)
  }, [open])

  const handleLookup = () => {
    if (docDigits.length !== 11 && docDigits.length !== 14) {
      setError("Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.")
      return
    }
    setError(null)
    setName("")
    setPhone("")
    setLookupDoc(docDigits)
  }

  const amountValue = parseCurrency(amount)
  const clientReady =
    lookupState === "found" ||
    (lookupState === "not-found" && name.trim().length > 2 && digits(phone).length >= 10)
  const canSubmit = clientReady && !!productId && amountValue > 0 && acceptedTerm
  const submitting = createProposal.isPending || createClient.isPending || updateClient.isPending

  const handleSubmit = async (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!canSubmit) return
    setError(null)
    const phoneDigits = digits(phone)

    try {
      let documentNumber = client?.documentNumber ?? docDigits

      if (lookupState === "not-found") {
        // T09: cadastra o cliente antes da proposta (a API não faz os dois juntos — ver P24).
        const created = await createClient.mutateAsync({
          person_type: personType,
          document_number: docDigits,
          name: name.trim(),
          phone: phoneDigits,
          headquarters_id: headquartersId || undefined,
          class_id: classId || undefined,
          subclass_id: subclassId || undefined,
        })
        documentNumber = created.documentNumber
      } else if (client && phoneDigits !== digits(client.phone ?? "")) {
        // T08: o WhatsApp mudou — atualiza o cadastro.
        await updateClient.mutateAsync({ id: client.id, input: { phone: phoneDigits } })
      }

      const proposal = await createProposal.mutateAsync({
        client_document: documentNumber,
        product_id: productId,
        operator_id: operatorId || undefined,
        requested_amount: amountValue,
        accepted_term: acceptedTerm,
        responsible_name: name.trim() || undefined,
        responsible_phone: phoneDigits || undefined,
      })
      // Não chama onOpenChange(false): a navegação desmonta o modal (evita voltar para /proposals).
      router.push(`/proposals/${proposal.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao criar a proposta.")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Content className="max-w-[720px]">
        <form onSubmit={handleSubmit}>
          <Dialog.Header>
            <Dialog.Title>Nova proposta</Dialog.Title>
            <Dialog.Description>Registre uma nova solicitação de crédito.</Dialog.Description>
          </Dialog.Header>

          <Dialog.Body className="flex flex-col gap-6">
            {/* Cliente */}
            <section className="flex flex-col gap-3">
              <h3 className="text-base font-semibold text-text-primary">Cliente</h3>
              <Field
                label="Documento"
                htmlFor="np-document"
                hint={
                  lookupState === "idle"
                    ? "Localize o cliente pelo CPF/CNPJ para preencher nome e WhatsApp."
                    : undefined
                }
              >
                <div className="flex gap-3">
                  <Input
                    id="np-document"
                    value={documentValue}
                    onChange={(event) => {
                      setDocumentValue(maskDocumentInput(event.target.value))
                      setLookupDoc("")
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault()
                        handleLookup()
                      }
                    }}
                    placeholder="CPF / CNPJ do cliente"
                    inputMode="numeric"
                    className={inputClass}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleLookup}
                    disabled={lookup.isFetching}
                    className="h-10 rounded-[10px] border-border-default bg-white px-4 font-semibold text-text-primary"
                  >
                    {lookup.isFetching ? "Buscando..." : "Localizar"}
                  </Button>
                </div>
              </Field>

              {lookupState === "found" ? (
                <Alert tone="success" title="Cliente encontrado">
                  Nome e WhatsApp foram preenchidos a partir do cadastro.
                </Alert>
              ) : null}
              {lookupState === "not-found" ? (
                <Alert tone="warning" title="Cliente não encontrado">
                  Cadastre o cliente aqui mesmo. Ele entra na carteira quando a proposta for salva.
                </Alert>
              ) : null}

              {lookupState !== "idle" ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Nome do cliente" htmlFor="np-name">
                    <Input
                      id="np-name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="Nome completo do cliente"
                      readOnly={lookupState === "found"}
                      className={inputClass}
                    />
                  </Field>
                  <Field
                    label="WhatsApp do cliente"
                    htmlFor="np-phone"
                    hint={lookupState === "found" ? "Edite se o número mudou." : undefined}
                  >
                    <Input
                      id="np-phone"
                      value={phone}
                      onChange={(event) => setPhone(maskPhoneInput(event.target.value))}
                      placeholder="(00) 00000-0000"
                      inputMode="tel"
                      className={inputClass}
                    />
                  </Field>
                </div>
              ) : null}

              {lookupState === "not-found" ? (
                expanded ? (
                  <div className="grid grid-cols-1 gap-3 rounded-[10px] bg-bg-subtle p-3.5 sm:grid-cols-2">
                    {personType === "INDIVIDUAL" ? (
                      <div className="sm:col-span-2">
                        <Field label="Empresa" htmlFor="np-company">
                          <NativeSelect
                            id="np-company"
                            value={headquartersId}
                            onChange={(event) => setHeadquartersId(event.target.value)}
                            className={inputClass}
                          >
                            <option value="">Selecione a empresa do cliente</option>
                            {companies.map((company) => (
                              <option key={company.id} value={company.id}>
                                {company.name}
                              </option>
                            ))}
                          </NativeSelect>
                        </Field>
                      </div>
                    ) : null}
                    <Field label="Classe" optional htmlFor="np-class">
                      <NativeSelect
                        id="np-class"
                        value={classId}
                        onChange={(event) => {
                          setClassId(event.target.value)
                          setSubclassId("")
                        }}
                        className={inputClass}
                      >
                        <option value="">Selecione uma classe</option>
                        {classes.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.code} · {item.name}
                          </option>
                        ))}
                      </NativeSelect>
                    </Field>
                    <Field label="Subclasse" optional htmlFor="np-subclass">
                      <NativeSelect
                        id="np-subclass"
                        value={subclassId}
                        onChange={(event) => setSubclassId(event.target.value)}
                        disabled={!subclasses.length}
                        className={inputClass}
                      >
                        <option value="">Selecione uma subclasse</option>
                        {subclasses.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.code} · {item.name}
                          </option>
                        ))}
                      </NativeSelect>
                    </Field>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setExpanded(true)}
                    className="self-start text-sm font-medium text-brand-primary hover:underline"
                  >
                    + Expandir dados de classificação/empresa
                  </button>
                )
              ) : null}
            </section>

            {/* Dados da proposta */}
            <section className="flex flex-col gap-3">
              <h3 className="text-base font-semibold text-text-primary">Dados da proposta</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Produto" htmlFor="np-product">
                  <NativeSelect
                    id="np-product"
                    value={productId}
                    onChange={(event) => setProductId(event.target.value)}
                    className={inputClass}
                  >
                    <option value="">Selecione um produto</option>
                    {products?.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
                <Field label="Operador" optional htmlFor="np-operator">
                  <NativeSelect
                    id="np-operator"
                    value={operatorId}
                    onChange={(event) => setOperatorId(event.target.value)}
                    className={inputClass}
                  >
                    <option value="">Selecione um operador</option>
                    {operators?.map((operator) => (
                      <option key={operator.id} value={operator.id}>
                        {operator.fullName}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
                <Field label="Valor da solicitação" htmlFor="np-amount">
                  <Input
                    id="np-amount"
                    value={amount}
                    onChange={(event) => setAmount(maskCurrencyInput(event.target.value))}
                    placeholder="R$ 0,00"
                    inputMode="numeric"
                    className={inputClass}
                  />
                </Field>
              </div>
            </section>

            <label className="flex cursor-pointer items-start gap-3 text-sm text-text-primary">
              <input
                type="checkbox"
                checked={acceptedTerm}
                onChange={(event) => setAcceptedTerm(event.target.checked)}
                className="mt-0.5 size-[18px] shrink-0 rounded-[4px] border-border-default accent-brand-primary"
              />
              Declaro que li e concordo com o Termo de Aceite do Parceiro, estando ciente das regras
              de negócio e das condições para prosseguimento desta indicação.
            </label>

            {lookupFailed ? (
              <ErrorNote className="m-0">
                Não foi possível buscar o cliente. {lookup.error?.message}
              </ErrorNote>
            ) : null}
            {error ? <ErrorNote className="m-0">{error}</ErrorNote> : null}
          </Dialog.Body>

          <Dialog.Footer>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-[8px] border-border-default bg-white px-5 font-semibold text-text-primary"
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={!canSubmit || submitting} className="px-5">
              {submitting ? "Criando..." : "Criar proposta"}
            </Button>
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog>
  )
}
