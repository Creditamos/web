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
  BANK_SENT: "Enviada ao banco",
  BANK_DECISION: "Resposta do banco",
  NO_BANK_AVAILABLE: "Nenhum banco disponível",
  NOTICE_SENT: "Aviso enviado",
  OPERATOR_TERM_SENT: "Termo enviado ao operador",
  OPERATOR_TERM_ACCEPTED: "Operador confirmou o termo",
  OPERATOR_TERM_DECLINED: "Operador recusou o termo",
  QUOTE_DOCUMENT_ATTACHED: "Cotação anexada",
}

const NOTICE_STAGE_LABELS: Record<string, string> = {
  CLIENT_AUTHORIZED: "cliente autorizou",
  CLIENT_DECLINED: "cliente não autorizou",
  IN_REVIEW: "em análise",
  PENDING_DOCUMENTS: "documentos pendentes",
  APPROVED: "aprovada",
  CONTRACT_SENT: "contrato enviado",
  CREDIT_RELEASED: "crédito liberado",
  NOT_APPROVED: "não aprovada",
  CANCELLED: "cancelada",
}

/** F17: resultado de cada banco, no histórico. */
function bankDecisionSummary(payload: Record<string, unknown>): string | null {
  const bank = textValue(payload.supplierName) ?? "Banco"
  const by = textValue(payload.actor)
  const byPanel = by && !by.startsWith("operador:") ? ` · por ${by}` : ""
  switch (payload.decision) {
    case "APPROVED":
      return `${bank} aprovou${byPanel}`
    case "REJECTED": {
      const reason = textValue(payload.reasonLabel)
      const note = textValue(payload.note)
      return `${bank} recusou${reason ? ` · motivo: ${reason}` : ""}${note ? ` (${note})` : ""}${byPanel}`
    }
    case "NO_RESPONSE":
      return `${bank} não respondeu; enviada ao próximo banco${byPanel}`
    case "REPLACED":
      return `${bank} trocado por outro banco${byPanel}`
    default:
      return null
  }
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
    case "BANK_SENT": {
      const bank = textValue(payload.supplierName)
      const product = textValue(payload.productName)
      const label = [bank, product].filter(Boolean).join(" · ")
      if (payload.position === "manual") {
        const by = textValue(payload.actor)
        return `${label} · escolhido fora da ordem${by ? ` por ${by}` : ""}`
      }
      if (typeof payload.linePriority === "number" && payload.position === "order") {
        return `${label} · ${payload.linePriority}º da ordem da linha`
      }
      return label || null
    }
    case "BANK_DECISION":
      return bankDecisionSummary(payload)
    case "OPERATOR_TERM_SENT": {
      const name = textValue(payload.operatorName)
      return name ? `${name} recebeu o resumo e o link do termo, sem os dados do cliente` : null
    }
    case "OPERATOR_TERM_ACCEPTED": {
      const name = textValue(payload.operatorName)
      const saved = payload.signatureSource === "saved" ? " com a assinatura salva" : ""
      return name ? `${name} confirmou${saved} e recebeu os dados do cliente` : null
    }
    case "QUOTE_DOCUMENT_ATTACHED": {
      const name = textValue(payload.name)
      const actor = textValue(payload.actor)
      return name ? `${name}${actor ? ` · por ${actor}` : ""}` : null
    }
    case "OPERATOR_TERM_DECLINED": {
      const name = textValue(payload.operatorName)
      return name ? `${name} recusou; os dados do cliente continuam bloqueados para ele` : null
    }
    case "NO_BANK_AVAILABLE": {
      if (payload.final === true) {
        const reason = textValue(payload.reasonLabel)
        return `O último banco da ordem recusou${reason ? ` (${reason})` : ""}: proposta recusada`
      }
      return "Nenhum banco da ordem atende esta proposta. Escolha um banco no painel."
    }
    case "NOTICE_SENT": {
      // F16: para quem, de qual etapa, e o texto enviado.
      const to = payload.to === "partner" ? "Parceiro" : "Cliente"
      const stage = NOTICE_STAGE_LABELS[String(payload.stage)] ?? null
      const phone = textValue(payload.phone)
      const text = textValue(payload.text)
      return [`${to}${stage ? ` · ${stage}` : ""}${phone ? ` · ${phone}` : ""}`, text]
        .filter(Boolean)
        .join(": ")
    }
    case "STATUS_CHANGED": {
      const documents = textValue(payload.documents)
      if (documents) return `Documentos: ${documents}`
      const approved = textValue(payload.approvedAmount)
      if (approved) {
        const value = Number(approved).toLocaleString("pt-BR", {
          style: "currency",
          currency: "BRL",
        })
        return `Valor aprovado: ${value}`
      }
      return null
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
