"use client"

import { PrinterIcon } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { use, useEffect, useRef } from "react"
import { Button } from "@/components/button"
import { DetailList } from "@/components/detail-list"
import { ErrorNote } from "@/components/error-note"
import { Loading } from "@/components/loading"
import { ProposalEvidenceView } from "@/components/proposal-evidence"
import {
  PROPOSAL_STATUS_LABELS,
  proposalCode,
  proposalProductName,
  useProposal,
  useProposalEvidence,
} from "@/features/proposals"
import { formatDateTime, maskDocument } from "@/lib/format"

/** F10: comprovantes em uma página só, para imprimir ou "Salvar como PDF". */
export default function ProposalEvidencePrintPage({
  params,
}: {
  params: Promise<{ proposalId: string }>
}) {
  const { proposalId } = use(params)
  const autoPrint = useSearchParams().get("imprimir") === "1"
  const proposal = useProposal(proposalId)
  const evidence = useProposalEvidence(proposalId)
  const printed = useRef(false)
  const ready = !!proposal.data && !!evidence.data

  useEffect(() => {
    if (!ready || !autoPrint || printed.current) return
    printed.current = true
    // Espera as imagens das assinaturas antes de abrir a impressão.
    const timer = window.setTimeout(() => window.print(), 600)
    return () => window.clearTimeout(timer)
  }, [ready, autoPrint])

  if (proposal.isLoading || evidence.isLoading) return <Loading />
  if (!proposal.data || !evidence.data) {
    return <ErrorNote>Não foi possível carregar os comprovantes desta proposta.</ErrorNote>
  }
  const p = proposal.data

  return (
    <article className="flex flex-col gap-6 text-text-primary print:text-black">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Creditamos</p>
          <h1 className="text-xl font-semibold">Comprovantes da proposta {proposalCode(p)}</h1>
          <p className="text-xs text-muted-foreground">Gerado em {formatDateTime(new Date())}</p>
        </div>
        <Button className="print:hidden" onClick={() => window.print()}>
          <PrinterIcon />
          Baixar PDF
        </Button>
      </header>

      <DetailList
        items={[
          { label: "Cliente", value: p.client.name },
          { label: "Documento", value: maskDocument(p.client.documentNumber) },
          { label: "Produto", value: proposalProductName(p) },
          { label: "Situação", value: PROPOSAL_STATUS_LABELS[p.status] ?? p.status },
          { label: "Criada em", value: formatDateTime(p.createdAt) },
        ]}
      />

      <ProposalEvidenceView proposalId={proposalId} evidence={evidence.data} printable />
    </article>
  )
}
