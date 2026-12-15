"use client"

import { AlertTriangleIcon, ChevronDownIcon } from "lucide-react"
import { useOperatorCoverage } from "@/features/operators"
import { ALL_AREA_CODES, summarizeAreaCodes } from "@/lib/area-codes"

/**
 * F06: avisos de cobertura dos operadores. Mostra os bancos sem operador
 * padrão e, por banco e produto, os DDDs que nenhum operador atende (essas
 * propostas vão para o operador padrão).
 */
export function OperatorCoverageNotice() {
  const { data } = useOperatorCoverage()
  if (!data) return null

  const withoutDefault = data.filter((entry) => !entry.defaultOperator)
  // Por banco, junta os produtos que têm o mesmo aviso, para não repetir a frase.
  const gaps: Array<{ key: string; supplier: string; products: string[]; message: string }> = []
  for (const entry of data) {
    const byMessage = new Map<string, string[]>()
    for (const product of entry.products) {
      if (product.uncoveredAreaCodes.length === 0) continue
      const message =
        product.operatorCount === 0
          ? "nenhum operador atende"
          : product.uncoveredAreaCodes.length === ALL_AREA_CODES.length
            ? "os operadores ainda não têm DDDs"
            : `${product.uncoveredAreaCodes.length} DDDs sem operador (${summarizeAreaCodes(product.uncoveredAreaCodes)})`
      byMessage.set(message, [...(byMessage.get(message) ?? []), product.name])
    }
    for (const [message, products] of byMessage) {
      gaps.push({
        key: `${entry.supplier.id}-${message}`,
        supplier: entry.supplier.name,
        products,
        message,
      })
    }
  }
  const productCount = gaps.reduce((total, gap) => total + gap.products.length, 0)
  if (withoutDefault.length === 0 && gaps.length === 0) return null

  return (
    <section
      aria-label="Avisos de cobertura dos operadores"
      className="flex flex-col gap-3 rounded-[14px] bg-status-awaiting-bg px-5 py-4"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-status-awaiting-fg" aria-hidden />
        <div className="flex flex-col gap-1 text-sm">
          <p className="font-semibold text-status-awaiting-fg">Cobertura dos operadores</p>
          {withoutDefault.length > 0 ? (
            <p className="text-text-primary">
              <span className="font-medium">Sem operador padrão:</span>{" "}
              {withoutDefault.map((entry) => entry.supplier.name).join(", ")}. As propostas de DDDs
              sem operador nesses bancos ficam sem operador, para distribuir pelo painel.
            </p>
          ) : null}
          {gaps.length > 0 ? (
            <p className="text-text-primary">
              Nos DDDs sem operador, a proposta vai para o operador padrão do banco.
            </p>
          ) : null}
        </div>
      </div>

      {gaps.length > 0 ? (
        <details className="group pl-6.5 text-sm">
          <summary className="flex cursor-pointer list-none items-center gap-1 font-medium text-text-primary">
            DDDs sem operador em {productCount} {productCount === 1 ? "produto" : "produtos"}
            <ChevronDownIcon className="size-4 transition-transform group-open:rotate-180" />
          </summary>
          <ul className="mt-2 flex flex-col gap-1.5">
            {gaps.map((gap) => (
              <li key={gap.key} className="text-text-secondary">
                <span className="font-medium text-text-primary">
                  {gap.supplier} · {gap.products.join(", ")}:
                </span>{" "}
                {gap.message}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  )
}
