"use client"

import { useState } from "react"
import { Alert } from "@/components/alert"
import { AreaCodePicker } from "@/components/area-code-picker"
import { Button } from "@/components/button"
import { ErrorNote } from "@/components/error-note"
import { FormField } from "@/components/form-field"
import { Input } from "@/components/input"
import { NativeSelect } from "@/components/select-native"
import { type OperatorSubmitValues, useOperators } from "@/features/operators"
import { useProducts } from "@/features/products"
import { useSuppliers } from "@/features/suppliers"
import { maskCpfInput, maskPhoneInput } from "@/lib/format"

export interface OperatorFormInitialValues {
  supplier_id?: string
  code?: string
  full_name?: string
  cpf?: string
  phone?: string
  email?: string
  rg?: string
  birth_date?: string
  product_ids?: string[]
  area_codes?: string[]
  is_default?: boolean
}

interface OperatorFormProps {
  /** Na edição: o próprio operador, para o aviso de troca do operador padrão. */
  operatorId?: string
  initialValues?: OperatorFormInitialValues
  submitLabel: string
  submitting?: boolean
  error?: string | null
  onSubmit: (values: OperatorSubmitValues) => Promise<void> | void
}

function cleanDigits(value: string | undefined): string | undefined {
  const digits = (value ?? "").replace(/\D/g, "")
  return digits || undefined
}

/** O campo mostra só o número nacional; a API guarda com DDI 55, como no seed. */
function phoneWithCountryCode(value: string | undefined): string | undefined {
  const digits = cleanDigits(value)
  if (!digits) return undefined
  return digits.length <= 11 ? `55${digits}` : digits
}

function cleanOptional(value: string | undefined): string | undefined {
  const trimmed = (value ?? "").trim()
  return trimmed || undefined
}

export function OperatorForm({
  operatorId,
  initialValues,
  submitLabel,
  submitting = false,
  error = null,
  onSubmit,
}: OperatorFormProps) {
  // P51: ativos e, se for o caso, o fornecedor atual mesmo inativo — a edição
  // não pode perder o vínculo só porque o fornecedor foi desativado.
  const { data: allSuppliers } = useSuppliers("all")
  const suppliers = allSuppliers?.filter(
    (supplier) => supplier.isActive || supplier.id === initialValues?.supplier_id,
  )

  const [supplierId, setSupplierId] = useState(initialValues?.supplier_id ?? "")
  const [code, setCode] = useState(initialValues?.code ?? "")
  const [fullName, setFullName] = useState(initialValues?.full_name ?? "")
  const [cpf, setCpf] = useState(maskCpfInput(initialValues?.cpf ?? ""))
  const [phone, setPhone] = useState(maskPhoneInput(initialValues?.phone ?? ""))
  const [email, setEmail] = useState(initialValues?.email ?? "")
  const [rg, setRg] = useState(initialValues?.rg ?? "")
  const [birthDate, setBirthDate] = useState(initialValues?.birth_date ?? "")
  const [productIds, setProductIds] = useState<Set<string>>(
    new Set(initialValues?.product_ids ?? []),
  )
  const [areaCodes, setAreaCodes] = useState<Set<string>>(new Set(initialValues?.area_codes ?? []))
  const [isDefault, setIsDefault] = useState(initialValues?.is_default ?? false)

  // F05: só os produtos do banco escolhido (os inativos só se já marcados).
  const { data: allProducts } = useProducts()
  const supplierProducts = (allProducts ?? []).filter(
    (product) =>
      product.supplierId === supplierId && (product.isActive || productIds.has(product.id)),
  )

  // D01: quem é hoje o padrão do banco, para avisar que deixa de ser.
  const { data: operators } = useOperators()
  const currentDefault = operators?.find(
    (operator) =>
      operator.isDefault && operator.supplier?.id === supplierId && operator.id !== operatorId,
  )

  const changeSupplier = (next: string) => {
    setSupplierId(next)
    // Os produtos são do banco: trocar o banco limpa a seleção.
    if (next !== supplierId) setProductIds(new Set())
  }

  const toggleProduct = (id: string, checked: boolean) => {
    setProductIds((previous) => {
      const next = new Set(previous)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault()
    void onSubmit({
      supplier_id: supplierId,
      code,
      full_name: fullName,
      cpf: cleanDigits(cpf) ?? "",
      phone: phoneWithCountryCode(phone),
      email: cleanOptional(email),
      rg: cleanOptional(rg),
      birth_date: cleanOptional(birthDate),
      product_ids: [...productIds],
      area_codes: [...areaCodes].sort(),
      is_default: isDefault,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-foreground">Vínculo</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField htmlFor="operator-supplier" label="Banco">
            <NativeSelect
              id="operator-supplier"
              value={supplierId}
              onChange={(e) => changeSupplier(e.target.value)}
              required
            >
              <option value="">Selecione um banco</option>
              {suppliers?.map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.code} · {supplier.name}
                  {supplier.isActive ? "" : " (inativo)"}
                </option>
              ))}
            </NativeSelect>
          </FormField>

          <FormField htmlFor="operator-code" label="Código">
            <Input
              id="operator-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
              maxLength={20}
              placeholder="OP-006"
            />
          </FormField>
        </div>
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Produtos que atende</h2>
          <p className="text-sm text-text-secondary">
            O operador recebe só propostas destes produtos do banco dele.
          </p>
        </div>
        {!supplierId ? (
          <p className="text-sm text-text-secondary">Escolha o banco para ver os produtos.</p>
        ) : supplierProducts.length === 0 ? (
          <p className="text-sm text-text-secondary">Este banco não tem produtos cadastrados.</p>
        ) : (
          <fieldset className="grid gap-3 sm:grid-cols-2">
            <legend className="sr-only">Produtos que o operador atende</legend>
            {supplierProducts.map((product) => (
              <label
                key={product.id}
                className="flex cursor-pointer items-start gap-3 text-sm text-text-primary"
              >
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 accent-[var(--color-brand-primary)]"
                  checked={productIds.has(product.id)}
                  onChange={(event) => toggleProduct(product.id, event.target.checked)}
                />
                <span>
                  {product.code} · {product.name}
                  {product.isActive ? null : (
                    <span className="block text-xs text-text-secondary">Produto inativo</span>
                  )}
                </span>
              </label>
            ))}
          </fieldset>
        )}
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground">DDDs que atende</h2>
          <p className="text-sm text-text-secondary">
            A proposta vai para o operador que atende o DDD do telefone do cliente.
          </p>
        </div>
        <AreaCodePicker value={areaCodes} onChange={setAreaCodes} />
      </section>

      <section className="space-y-3">
        <label className="flex cursor-pointer items-start gap-3 text-sm text-text-primary">
          <input
            type="checkbox"
            className="mt-0.5 size-4 accent-[var(--color-brand-primary)]"
            checked={isDefault}
            onChange={(event) => setIsDefault(event.target.checked)}
          />
          <span>
            <span className="font-semibold">Operador padrão do banco</span>
            <span className="block text-text-secondary">
              Recebe as propostas dos DDDs que nenhum operador do banco atende. Só um por banco.
            </span>
          </span>
        </label>
        {isDefault && currentDefault && !initialValues?.is_default ? (
          <Alert tone="warning" title="O banco já tem um operador padrão">
            Hoje o padrão é {currentDefault.fullName}. Ao salvar, {currentDefault.fullName} deixa de
            ser o padrão.
          </Alert>
        ) : null}
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-foreground">Identificação</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField htmlFor="operator-full-name" label="Nome completo">
            <Input
              id="operator-full-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              minLength={3}
              maxLength={255}
              placeholder="João Pereira"
            />
          </FormField>

          <FormField htmlFor="operator-cpf" label="CPF">
            <Input
              id="operator-cpf"
              value={cpf}
              onChange={(e) => setCpf(maskCpfInput(e.target.value))}
              required
              inputMode="numeric"
              maxLength={14}
              placeholder="000.000.000-00"
            />
          </FormField>

          <FormField htmlFor="operator-phone" label="Telefone" optional>
            <Input
              id="operator-phone"
              value={phone}
              onChange={(e) => setPhone(maskPhoneInput(e.target.value))}
              inputMode="tel"
              maxLength={15}
              placeholder="(11) 99999-0000"
            />
          </FormField>

          <FormField htmlFor="operator-email" label="E-mail" optional>
            <Input
              id="operator-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={255}
              placeholder="joao.pereira@creditamos.com.br"
            />
          </FormField>

          <FormField htmlFor="operator-rg" label="RG" optional>
            <Input
              id="operator-rg"
              value={rg}
              onChange={(e) => setRg(e.target.value)}
              maxLength={20}
              placeholder="11.222.333-4"
            />
          </FormField>

          <FormField htmlFor="operator-birth-date" label="Data de nascimento" optional>
            <Input
              id="operator-birth-date"
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
            />
          </FormField>
        </div>
      </section>

      {error ? <ErrorNote className="m-0">{error}</ErrorNote> : null}

      <div className="sticky bottom-0 z-10 -mx-4 flex border-t border-border bg-white px-4 py-3 sm:static sm:mx-0 sm:justify-end sm:bg-transparent sm:px-0 sm:pt-4 sm:pb-0 max-sm:[&>button]:h-11 max-sm:[&>button]:w-full">
        <Button type="submit" disabled={submitting}>
          {submitting ? "Salvando..." : submitLabel}
        </Button>
      </div>
    </form>
  )
}
