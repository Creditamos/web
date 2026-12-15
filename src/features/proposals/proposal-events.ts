import type { ProposalEvent, ProposalEventType } from "./interfaces/credit-proposal.interface"

export const PROPOSAL_EVENT_LABELS: Record<ProposalEventType, string> = {
  PROPOSAL_CREATED: "Proposta registrada (WhatsApp)",
  PARTNER_TERM_ACCEPTED: "Parceiro assinou o termo da indicação",
  ACCEPTANCE_SENT: "Link de aceite enviado ao cliente",
  CLIENT_ACCEPTED: "Cliente aceitou a proposta",
  CLIENT_DECLINED: "Cliente recusou a proposta",
  SUBMITTED_TO_PORTAL: "Enviada para pré-análise do portal",
  PORTAL_RESPONSE: "Resposta do portal do banco",
  OPERATOR_ASSIGNED: "Operador designado",
  OPERATOR_DECISION: "Decisão do operador registrada",
  STATUS_CHANGED: "Status alterado",
}

/** F07: por que o operador foi escolhido. */
function operatorRoutingSummary(
  name: string | null,
  reason: string,
  areaCode: string | null,
): string {
  const ddd = areaCode ? `DDD ${areaCode}` : "DDD não identificado"
  switch (reason) {
    case "area-code":
      return `${name} · atende o ${ddd}`
    case "least-open":
      return `${name} · ${ddd}, com menos propostas em aberto`
    case "round-robin":
      return `${name} · ${ddd}, rodízio no empate`
    case "default":
      return `${name} · operador padrão do banco (nenhum operador atende o ${ddd})`
    case "unassigned":
      return `Sem operador · nenhum operador atende o ${ddd} e o banco não tem operador padrão`
    default:
      return name ?? reason
  }
}

export function proposalEventLabel(eventType: string): string {
  return PROPOSAL_EVENT_LABELS[eventType as ProposalEventType] ?? eventType
}

function textValue(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null
}

/**
 * Resumo legível do payload de um evento (decisão do portal, operador
 * designado, resultado do operador, etc.). Usa apenas dados destruturáveis
 * para consumo no painel.
 */
export function proposalEventSummary(event: ProposalEvent): string | null {
  const payload = event.payload
  if (!payload) return null

  switch (event.type) {
    case "PARTNER_TERM_ACCEPTED": {
      // F08: prova do aceite do parceiro (telefone, IP e assinatura usada).
      const parts = [
        textValue(payload.phone) ? `Telefone ${payload.phone}` : null,
        textValue(payload.ip) ? `IP ${payload.ip}` : null,
        payload.signature === "saved"
          ? "assinatura salva"
          : payload.signature === "new"
            ? "assinatura nova"
            : null,
      ].filter(Boolean)
      return parts.length ? parts.join(" · ") : null
    }
    case "PORTAL_RESPONSE": {
      const decision = textValue(payload.decision)
      const reference = textValue(payload.reference)
      if (decision && reference) return `${decision} · ${reference}`
      return decision ?? reference
    }
    case "OPERATOR_ASSIGNED": {
      const name = textValue(payload.operatorName)
      const reason = textValue(payload.reason)
      if (reason) return operatorRoutingSummary(name, reason, textValue(payload.areaCode))
      // Eventos de antes da F07 guardavam a região.
      const region = textValue(payload.region)
      if (name && region) return `${name} (${region})`
      return name
    }
    case "OPERATOR_DECISION": {
      const decision = textValue(payload.decision)
      const operatorId = textValue(payload.operatorId)
      if (decision && !operatorId) return decision
      return decision ?? null
    }
    case "ACCEPTANCE_SENT": {
      const channel = textValue(payload.channel)
      return channel ? `Canal: ${channel}` : null
    }
    case "SUBMITTED_TO_PORTAL": {
      return textValue(payload.reference)
    }
    default:
      return null
  }
}
