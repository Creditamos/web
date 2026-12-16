"use client"

import { PencilIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { use, useMemo } from "react"
import { BackLink } from "@/components/back-link"
import { Button } from "@/components/button"
import { Card } from "@/components/Card"
import { DataTable, type DataTableColumn } from "@/components/data-table"
import { DetailList } from "@/components/detail-list"
import { ErrorNote } from "@/components/error-note"
import { Loading } from "@/components/loading"
import { PageHeader } from "@/components/page-header"
import { PartnerInvite } from "@/components/partner-invite-card"
import { StatusBadge } from "@/components/status-badge"
import { TableSkeleton } from "@/components/table-skeleton"
import { Tag } from "@/components/tag"
import {
  networkSize,
  type Partner,
  type PartnerIndication,
  partnerChildren,
  partnerTypeLabel,
  representativeHref,
  usePartner,
  usePartnerIndications,
  usePartners,
} from "@/features/partners"
import { PROPOSAL_STATUS_TONES, proposalStatusLabel } from "@/features/proposals"
import { formatCurrency, formatDate, formatPhoneIntl, maskDocument } from "@/lib/format"
import { Can } from "@/lib/scopes"

const networkColumns: DataTableColumn<Partner>[] = [
  {
    key: "name",
    header: "Parceiro",
    cell: (p) => <span className="font-medium text-text-primary">{p.name}</span>,
  },
  { key: "type", header: "Tipo", cell: (p) => <Tag>{partnerTypeLabel(p)}</Tag> },
  {
    key: "phone",
    header: "WhatsApp",
    cell: (p) => (p.phone ? formatPhoneIntl(p.phone) : "—"),
  },
  { key: "network", header: "Rede dele", cell: (p) => p.networkCount },
  {
    key: "indications",
    header: "Indicações mês / total",
    cell: (p) => `${p.indicationsMonth} / ${p.indicationsTotal}`,
  },
]

const indicationColumns: DataTableColumn<PartnerIndication>[] = [
  {
    key: "code",
    header: "Proposta",
    cell: (i) => (i.code ? `#${String(i.code).padStart(4, "0")}` : "—"),
  },
  {
    key: "client",
    header: "Cliente",
    cell: (i) => <span className="font-medium text-text-primary">{i.clientName}</span>,
  },
  { key: "line", header: "Produto", cell: (i) => i.lineName ?? "—" },
  {
    key: "amount",
    header: "Valor",
    cell: (i) => (i.health ? "Cotação" : formatCurrency(i.requestedAmount)),
  },
  {
    key: "status",
    header: "Etapa",
    cell: (i) => (
      <StatusBadge tone={PROPOSAL_STATUS_TONES[i.status]}>
        {proposalStatusLabel(i.status, i.health)}
      </StatusBadge>
    ),
  },
  { key: "createdAt", header: "Indicada em", cell: (i) => formatDate(i.createdAt) },
]

export default function PartnerDetailPage({ params }: { params: Promise<{ partnerId: string }> }) {
  const { partnerId } = use(params)
  const router = useRouter()
  const { data: partner, isLoading, error } = usePartner(partnerId)
  const { data: partners } = usePartners("active")
  const indications = usePartnerIndications(partnerId)

  const children = useMemo(() => partnerChildren(partners ?? []), [partners])
  const direct = children.get(partnerId) ?? []

  if (isLoading) return <Loading />
  if (error || !partner) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Parceiro não encontrado"
          breadcrumb={<BackLink href="/partners" label="Parceiros" />}
        />
        <ErrorNote className="m-0">
          {error?.message ?? "Não foi possível carregar o parceiro."}
        </ErrorNote>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={<BackLink href="/partners" label="Parceiros" />}
        title={partner.name}
        description={`${partnerTypeLabel(partner)} · ${partner.code}`}
        actions={
          <div className="flex items-center gap-3">
            <StatusBadge tone={partner.isActive ? "success" : "muted"}>
              {partner.isActive ? "Ativo" : "Inativo"}
            </StatusBadge>
            <Can scope="clients:update">
              <Link href={`/clients/${partner.id}`}>
                <Button variant="outline">
                  <PencilIcon />
                  Editar cadastro
                </Button>
              </Link>
            </Can>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <Card.Header>
            <Card.Title>Cadastro</Card.Title>
          </Card.Header>
          <Card.Content>
            <DetailList
              items={[
                { label: "Tipo de parceiro", value: partnerTypeLabel(partner) },
                {
                  label: partner.personType === "CORPORATE" ? "CNPJ" : "CPF",
                  value: maskDocument(partner.documentNumber),
                },
                {
                  label: "WhatsApp (o bot reconhece por ele)",
                  value: partner.phone ? formatPhoneIntl(partner.phone) : "Sem telefone",
                },
                { label: "E-mail", value: partner.email ?? "—" },
                {
                  label: "Representante",
                  value: partner.representative ? (
                    <Link
                      href={representativeHref(partner.representative)}
                      className="text-primary hover:underline"
                    >
                      {partner.representative.name}
                    </Link>
                  ) : (
                    "—"
                  ),
                },
                {
                  label: "Produtos que pode indicar",
                  value: partner.productLines.length
                    ? partner.productLines.map((line) => line.name).join(", ")
                    : "Nenhum (o bot não oferece produtos)",
                },
                { label: "Parceiro desde", value: formatDate(partner.createdAt) },
              ]}
            />
          </Card.Content>
        </Card>

        <Card>
          <Card.Header>
            <Card.Title>Números</Card.Title>
          </Card.Header>
          <Card.Content>
            <DetailList
              items={[
                { label: "Indicações no mês", value: String(partner.indicationsMonth) },
                { label: "Indicações no total", value: String(partner.indicationsTotal) },
                {
                  label: "Última indicação",
                  value: partner.lastIndicationAt ? formatDate(partner.lastIndicationAt) : "—",
                },
                { label: "Parceiros diretos", value: String(direct.length) },
                { label: "Rede inteira", value: String(networkSize(partner.id, children)) },
                {
                  label: "Cadastros pelo convite",
                  value: `${partner.inviteSignups} (${partner.inviteApproved} ${
                    partner.inviteApproved === 1 ? "aprovado" : "aprovados"
                  })`,
                },
              ]}
            />
          </Card.Content>
        </Card>
      </div>

      <Card>
        <Card.Header>
          <div>
            <Card.Title>Link de convite</Card.Title>
            <Card.Description>
              Link próprio de {partner.name} para convidar a rede dele. Quem se cadastra por ele
              chega em Contatos já ligado a {partner.name}; depois da aprovação, entra na rede.
            </Card.Description>
          </div>
        </Card.Header>
        <Card.Content>
          <PartnerInvite
            partnerId={partner.id}
            inviterName={partner.name}
            sendToPhone={partner.phone}
          />
        </Card.Content>
      </Card>

      <Card>
        <Card.Header>
          <div>
            <Card.Title>Rede</Card.Title>
            <Card.Description>
              Parceiros ativos que têm {partner.name} como representante.
            </Card.Description>
          </div>
        </Card.Header>
        <Card.Content>
          {direct.length ? (
            <DataTable
              hideActions
              columns={networkColumns}
              rows={direct}
              getRowId={(p) => p.id}
              onRowClick={(p) => router.push(`/partners/${p.id}`)}
            />
          ) : (
            <p className="text-sm text-muted-foreground">Nenhum parceiro na rede dele ainda.</p>
          )}
        </Card.Content>
      </Card>

      <Card>
        <Card.Header>
          <div>
            <Card.Title>Indicações</Card.Title>
            <Card.Description>
              Propostas que este parceiro indicou, da mais nova para a mais antiga.
            </Card.Description>
          </div>
        </Card.Header>
        <Card.Content>
          {indications.isLoading ? (
            <TableSkeleton />
          ) : indications.error ? (
            <ErrorNote>
              Não foi possível carregar as indicações. {indications.error.message}
            </ErrorNote>
          ) : indications.data?.length ? (
            <DataTable
              hideActions
              columns={indicationColumns}
              rows={indications.data}
              getRowId={(i) => i.id}
              onRowClick={(i) => router.push(`/proposals/${i.id}`)}
            />
          ) : (
            <p className="text-sm text-muted-foreground">Nenhuma indicação ainda.</p>
          )}
        </Card.Content>
      </Card>
    </div>
  )
}
