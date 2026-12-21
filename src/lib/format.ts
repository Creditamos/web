const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
})

const dateFormatter = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" })

const dateTimeFormatter = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
})

export function formatCurrency(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—"
  const number = typeof value === "number" ? value : Number(value)
  if (!Number.isFinite(number)) return "—"
  return currencyFormatter.format(number)
}

/** F52: no Refinanciamento o parceiro não informa valor; o operador define com o cliente. */
export function formatRequestedAmount(value: string | number | null | undefined): string {
  return Number(value) > 0 ? formatCurrency(value) : "A definir"
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—"
  const date = typeof value === "string" ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return "—"
  return dateFormatter.format(date)
}

/**
 * Datas sem horário (ex.: nascimento) chegam como "1990-04-12" ou meia-noite UTC.
 * `new Date()` as leria em UTC e, no fuso de Brasília, mostraria o dia anterior.
 */
export function formatDateOnly(value: string | null | undefined): string {
  if (!value) return "—"
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  if (!match) return formatDate(value)
  const [, year, month, day] = match
  return `${day}/${month}/${year}`
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—"
  const date = typeof value === "string" ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return "—"
  return dateTimeFormatter.format(date)
}

export function shortId(id: string | undefined | null, length = 8): string {
  if (!id) return "—"
  if (id.length <= length) return id
  return `${id.slice(0, length)}…`
}

export function maskDocument(value: string | null | undefined): string {
  if (!value) return "—"
  const digits = value.replace(/\D/g, "")
  if (digits.length === 11) {
    return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4")
  }
  if (digits.length === 14) {
    return digits.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5")
  }
  return value
}

export function maskPhone(value: string | null | undefined): string {
  if (!value) return "—"
  const digits = value.replace(/\D/g, "")
  if (digits.length === 11) {
    return digits.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3")
  }
  if (digits.length === 10) {
    return digits.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3")
  }
  return value
}

/** Telefone com DDI, como no Figma: "+55 (19) 98825-7631". */
export function formatPhoneIntl(value: string | null | undefined): string {
  if (!value) return "—"
  const digits = value.replace(/\D/g, "")
  const national = digits.length >= 12 && digits.startsWith("55") ? digits.slice(2) : digits
  const masked = maskPhone(national)
  return masked === national ? value : `+55 ${masked}`
}

/** Máscara progressiva de CPF para campos de digitação: "39053344705" → "390.533.447-05". */
export function maskCpfInput(value: string): string {
  const d = value.replace(/\D/g, "").slice(0, 11)
  if (d.length <= 3) return d
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`
}

/**
 * Máscara progressiva de telefone nacional: "19988257631" → "(19) 98825-7631".
 * Um DDI 55 vindo da API (12–13 dígitos) é removido.
 */
export function maskPhoneInput(value: string): string {
  let d = value.replace(/\D/g, "")
  if (d.length >= 12 && d.startsWith("55")) d = d.slice(2)
  d = d.slice(0, 11)
  if (d.length === 0) return ""
  if (d.length <= 2) return `(${d}`
  const rest = d.slice(2)
  const split = d.length === 11 ? 5 : 4
  if (rest.length <= split) return `(${d.slice(0, 2)}) ${rest}`
  return `(${d.slice(0, 2)}) ${rest.slice(0, split)}-${rest.slice(split)}`
}
