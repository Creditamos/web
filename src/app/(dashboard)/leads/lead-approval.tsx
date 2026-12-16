"use client"

import { AlertTriangleIcon, CheckCircle2Icon, UserCheckIcon } from "lucide-react"
import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { Button } from "@/components/button"
import { ClientPicker, type ClientPickerValue } from "@/components/client-picker"
import { ErrorNote } from "@/components/error-note"
import { Input } from "@/components/input"
import { NativeSelect } from "@/components/select-native"
import { useClientClassifications, useClientProductLines } from "@/features/clients"
import { type Lead, useApprovePartner, useLead } from "@/features/leads"
import { useProductClasses } from "@/features/products"
import { maskDocument } from "@/lib/format"
import { Can } from "@/lib/scopes"

type PersonType = "INDIVIDUAL" | "CORPORATE"

function guessPersonType(lead: Lead): PersonType {
  if (lead.personType) return lead.personType
  return (lead.documentNumber ?? "").length === 14 ? "CORPORATE" : "INDIVIDUAL"
}

/**
 * F30 (D16, opção 1): a equipe aprova o cadastro e ele vira parceiro, já com
 * quem convidou como representante e os produtos dele. Avisa se o CPF/CNPJ
 * ou o telefone já estão em outro cadastro.
 */
export function LeadApproval({ lead }: { lead: Lead }) {
  const detail = useLead(lead.id)
  const approve = useApprovePartner()
  const { data: classifications } = useClientClassifications()
  const [personType, setPersonType] = useState<PersonType>(guessPersonType(lead))
  const [subclassId, setSubclassId] = useState("")
  const [document, setDocument] = useState(lead.documentNumber ?? "")
  const [representative, setRepresentative] = useState<ClientPickerValue | null>(lead.inviter)
  // D16: os produtos vêm marcados com os do representante, e a equipe ajusta aqui.
  const [products, setProducts] = useState<Set<string> | null>(null)
  const { data: productClasses } = useProductClasses()
  const representativeLines = useClientProductLines(representative?.id ?? "", !!representative)

  useEffect(() => {
    setPersonType(guessPersonType(lead))
    setSubclassId("")
    setDocument(lead.documentNumber ?? "")
    setRepresentative(lead.inviter)
    setProducts(null)
    approve.reset()
  }, [lead.id])

  // Troca de representante: os produtos voltam a ser os dele.
  useEffect(() => {
    setProducts(null)
  }, [representative?.id])
  const productLines = (productClasses ?? []).flatMap((productClass) => productClass.subclasses)
  const selectedProducts: Set<string> =
    products ??
    new Set(representative ? (representativeLines.data ?? []).map((line) => line.id) : [])
  const toggleProduct = (id: string, checked: boolean) => {
    const next = new Set(selectedProducts)
    if (checked) next.add(id)
    else next.delete(id)
    setProducts(next)
  }

  const subclasses = useMemo(
    () =>
      (classifications?.classes.find((c) => c.code === "2")?.subclasses ?? []).filter((s) =>
        s.allowedPersonTypes.includes(personType),
      ),
    [classifications, personType],
  )

  if (lead.client) {
    return (
      <p className="flex items-center gap-2 rounded-md bg-status-approved-bg px-3 py-2.5 text-sm text-text-primary">
        <CheckCircle2Icon className="size-4 shrink-0 text-status-approved-fg" aria-hidden />
        <span>
          Aprovado como parceiro:{" "}
          <Link
            href={`/partners/${lead.client.id}`}
            className="font-medium text-primary hover:underline"
          >
            {lead.client.name}
          </Link>{" "}
          ({lead.client.code})
        </span>
      </p>
    )
  }

  const duplicates = detail.data?.duplicates ?? []
  const digits = document.replace(/\D/g, "")
  const documentOk = personType === "CORPORATE" ? digits.length === 14 : digits.length === 11
  const created = approve.data

  if (created) {
    return (
      <p className="flex items-center gap-2 rounded-md bg-status-approved-bg px-3 py-2.5 text-sm text-text-primary">
        <CheckCircle2Icon className="size-4 shrink-0 text-status-approved-fg" aria-hidden />
        <span>
          Parceiro criado:{" "}
          <Link
            href={`/partners/${created.id}`}
            className="font-medium text-primary hover:underline"
          >
            {created.name}
          </Link>{" "}
          ({created.code}). O bot já reconhece o WhatsApp dele.
        </span>
      </p>
    )
  }

  return (
    <Can scope="clients:create">
      <form
        className="flex flex-col gap-3 border-t border-border pt-4"
        onSubmit={(event) => {
          event.preventDefault()
          approve.mutate({
            leadId: lead.id,
            input: {
              subclass_id: subclassId,
              person_type: personType,
              document_number: digits,
              master_agent_id: representative?.id ?? null,
              product_line_ids: [...selectedProducts],
            },
          })
        }}
      >
        <div>
          <h3 className="text-sm font-semibold text-text-primary">Aprovar como parceiro</h3>
          <p className="text-xs text-text-secondary">
            Cria o cadastro de parceiro com estes dados.
            {lead.inviter
              ? ` Entra na rede de ${lead.inviter.name}, com os produtos marcados abaixo.`
              : ""}{" "}
            Os dados bancários e documentos você completa depois em Editar cadastro.
          </p>
        </div>

        {duplicates.length ? (
          <div className="flex items-start gap-2 rounded-md bg-status-awaiting-bg px-3 py-2.5 text-sm text-status-awaiting-fg">
            <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
            <div className="flex flex-col gap-1">
              <span>Já existe cadastro com os mesmos dados:</span>
              <ul className="flex flex-col gap-0.5">
                {duplicates.map((dup) => (
                  <li key={dup.id}>
                    <Link
                      href={dup.isPartner ? `/partners/${dup.id}` : `/clients/${dup.id}`}
                      className="font-medium underline-offset-4 hover:underline"
                    >
                      {dup.code} · {dup.name}
                    </Link>{" "}
                    ({dup.match === "document" ? "mesmo CPF/CNPJ" : "mesmo telefone"}
                    {dup.isPartner ? ", já é parceiro" : ""})
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5 text-sm text-text-secondary">
            <label htmlFor="approve-person-type">Perfil</label>
            <NativeSelect
              id="approve-person-type"
              value={personType}
              onChange={(event) => {
                setPersonType(event.target.value as PersonType)
                setSubclassId("")
              }}
            >
              <option value="INDIVIDUAL">Pessoa Física</option>
              <option value="CORPORATE">Pessoa Jurídica</option>
            </NativeSelect>
          </div>
          <div className="flex flex-col gap-1.5 text-sm text-text-secondary">
            <label htmlFor="approve-document">{personType === "CORPORATE" ? "CNPJ" : "CPF"}</label>
            <Input
              id="approve-document"
              value={documentOk ? maskDocument(digits) : document}
              onChange={(event) => setDocument(event.target.value)}
              inputMode="numeric"
              placeholder={personType === "CORPORATE" ? "00.000.000/0000-00" : "000.000.000-00"}
            />
          </div>
          <div className="flex flex-col gap-1.5 text-sm text-text-secondary">
            <label htmlFor="approve-subclass">Tipo de parceiro</label>
            <NativeSelect
              id="approve-subclass"
              value={subclassId}
              onChange={(event) => setSubclassId(event.target.value)}
              required
            >
              <option value="">Selecione…</option>
              {subclasses.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name.replace(/^Parceiro\s+/i, "")}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="flex flex-col gap-1.5 text-sm text-text-secondary">
            <label htmlFor="approve-representative">Representante</label>
            <ClientPicker
              id="approve-representative"
              value={representative}
              onChange={setRepresentative}
              params={{ partners: true }}
              placeholder="Sem representante"
              emptyText="Nenhum parceiro encontrado"
            />
          </div>
        </div>

        <fieldset className="flex flex-col gap-2 text-sm text-text-secondary">
          <legend className="mb-1.5">
            Produtos que pode indicar
            {representative ? (
              <span className="block text-xs">
                Já vêm marcados os de {representative.name}; ajuste se precisar.
              </span>
            ) : null}
          </legend>
          {representative && representativeLines.isLoading ? (
            <span className="text-xs">Carregando os produtos do representante…</span>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {productLines.map((line) => (
                <label
                  key={line.id}
                  className="flex cursor-pointer items-start gap-2.5 text-sm text-text-primary"
                >
                  <input
                    type="checkbox"
                    checked={selectedProducts.has(line.id)}
                    onChange={(event) => toggleProduct(line.id, event.target.checked)}
                    className="mt-0.5 size-[18px] shrink-0 rounded-[4px] border-border-default accent-brand-primary"
                  />
                  <span>
                    {line.code} · {line.name}
                  </span>
                </label>
              ))}
            </div>
          )}
          {selectedProducts.size === 0 && !representativeLines.isLoading ? (
            <span className="text-xs text-status-awaiting-fg">
              Sem produto marcado, o bot não oferece nada para indicar.
            </span>
          ) : null}
        </fieldset>

        {approve.error ? (
          <ErrorNote>Não foi possível aprovar. {approve.error.message}</ErrorNote>
        ) : null}
        <div className="flex justify-end">
          <Button type="submit" disabled={!subclassId || !documentOk || approve.isPending}>
            <UserCheckIcon />
            {approve.isPending ? "Aprovando..." : "Aprovar como parceiro"}
          </Button>
        </div>
      </form>
    </Can>
  )
}
