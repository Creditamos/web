"use client"

import { FileTextIcon, MessageCircleIcon, PencilIcon, UsersIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { use, useMemo } from "react"
import { BackLink } from "@/components/back-link"
import { Button } from "@/components/button"
import { Card } from "@/components/Card"
import { DataTable, type DataTableColumn } from "@/components/data-table"
import { EmptyState } from "@/components/empty-state"
import { ErrorNote } from "@/components/error-note"
import { Loading } from "@/components/loading"
import { PageHeader } from "@/components/page-header"
import { PartnerBotActivityCard } from "@/components/partner-bot-activity"
import { PartnerInvite } from "@/components/partner-invite-card"
import { StatCard } from "@/components/stat-card"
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
import { formatDate, formatPhoneIntl, formatRequestedAmount, maskDocument } from "@/lib/format"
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
    cell: (i) => (i.health ? "Cotação" : formatRequestedAmount(i.requestedAmount)),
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

  const directCount = direct.length
  const whole = networkSize(partner.id, children)
  const whatsapp = partner.phone ? `https://wa.me/${partner.phone.replace(/\D/g, "")}` : null
  const subtitle = [
    partnerTypeLabel(partner),
    `código ${partner.code}`,
    partner.representative ? `na rede de ${partner.representative.name}` : null,
  ]
    .filter(Boolean)
    .join(" · ")

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={<BackLink href="/partners" label="Parceiros" />}
        title={partner.name}
        description={subtitle}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge tone={partner.isActive ? "success" : "muted"}>
              {partner.isActive ? "Ativo" : "Inativo"}
            </StatusBadge>
            {whatsapp ? (
              <Button
                variant="outline"
                onClick={() => window.open(whatsapp, "_blank", "noopener,noreferrer")}
              >
                <MessageCircleIcon />
                WhatsApp
              </Button>
            ) : null}
            <Can scope="clients:update">
              {/* F38: abre direto o formulário, na aba Organização. */}
              <Link href={`/clients/${partner.id}?aba=organizacao`}>
                <Button variant="outline">
                  <PencilIcon />
                  Editar cadastro
                </Button>
              </Link>
            </Can>
          </div>
        }
      />

      <Card>
        <Card.Header>
          <div>
            <Card.Title>Convite para a rede</Card.Title>
            <Card.Description>
              Quem se cadastra pelo link de {partner.name} chega em Contatos já ligado a ele e,
              depois da aprovação, entra na rede.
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

      <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-4">
        <StatCard
          label="Indicações no mês"
          value={partner.indicationsMonth}
          hint={
            partner.lastIndicationAt
              ? `Última em ${formatDate(partner.lastIndicationAt)}`
              : "Nenhuma indicação ainda"
          }
        />
        <StatCard
          label="Indicações no total"
          value={partner.indicationsTotal}
          hint={`Parceiro desde ${formatDate(partner.createdAt)}`}
        />
        <StatCard
          label="Parceiros na rede"
          value={whole}
          hint={`${directCount} ${directCount === 1 ? "direto" : "diretos"}`}
        />
        <StatCard
          label="Produtos habilitados"
          value={partner.productLines.length}
          hint={
            partner.productLines.length ? "O bot oferece só esses" : "O bot não oferece produtos"
          }
        />
      </div>

      <Card>
        <Card.Header>
          <Card.Title>Cadastro</Card.Title>
        </Card.Header>
        <Card.Content>
          <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: "Tipo", value: partnerTypeLabel(partner) },
              {
                label: partner.personType === "CORPORATE" ? "CNPJ" : "CPF",
                value: maskDocument(partner.documentNumber),
              },
              {
                label: "WhatsApp (o bot reconhece por ele)",
                value: partner.phone ? (
                  formatPhoneIntl(partner.phone)
                ) : (
                  <span className="text-status-awaiting-fg">Sem WhatsApp: o bot não reconhece</span>
                ),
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
              { label: "Parceiro desde", value: formatDate(partner.createdAt) },
            ].map((item) => (
              <div key={item.label} className="flex min-w-0 flex-col gap-1">
                <dt className="text-xs text-text-secondary">{item.label}</dt>
                <dd className="text-sm font-medium [overflow-wrap:anywhere] text-text-primary">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-2 border-t border-border pt-4">
            <p className="text-xs text-text-secondary">Produtos que pode indicar</p>
            {partner.productLines.length ? (
              <div className="flex flex-wrap gap-1.5">
                {partner.productLines.map((line) => (
                  <Tag key={line.code}>{line.name}</Tag>
                ))}
              </div>
            ) : (
              <p className="text-sm text-status-awaiting-fg">
                Nenhum.{" "}
                <Link
                  href={`/clients/${partner.id}`}
                  className="font-medium underline underline-offset-2"
                >
                  Marque os produtos no cadastro
                </Link>{" "}
                para o bot oferecer.
              </p>
            )}
          </div>
        </Card.Content>
      </Card>

      <Card>
        <Card.Header>
          <div>
            <Card.Title>Indicações</Card.Title>
            <Card.Description>
              Propostas que {partner.name} indicou, da mais nova para a mais antiga.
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
            <EmptyState
              icon={<FileTextIcon className="size-5" />}
              title="Nenhuma indicação ainda"
              description="As propostas indicadas pelo WhatsApp aparecem aqui."
            />
          )}
        </Card.Content>
      </Card>

      <Can scope="proposals:read">
        <PartnerBotActivityCard partnerId={partner.id} partnerName={partner.name} />
      </Can>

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
            <EmptyState
              icon={<UsersIcon className="size-5" />}
              title="Ninguém na rede ainda"
              description="Envie o link de convite: quem for aprovado aparece aqui."
            />
          )}
        </Card.Content>
      </Card>
    </div>
  )
}
