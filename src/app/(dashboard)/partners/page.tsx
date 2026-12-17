"use client"

import { ChevronDownIcon, ChevronRightIcon, LinkIcon, SearchIcon, UsersIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import { Button } from "@/components/button"
import { Dialog } from "@/components/Dialog"
import { columnSortValues, DataTable, type DataTableColumn } from "@/components/data-table"
import { EmptyState } from "@/components/empty-state"
import { ErrorNote } from "@/components/error-note"
import { FilterSelect } from "@/components/filter-select"
import { PageHeader } from "@/components/page-header"
import { Pagination } from "@/components/pagination"
import { PartnerInvite } from "@/components/partner-invite-card"
import { SearchInput } from "@/components/search-input"
import { SegmentedControl } from "@/components/segmented-control"
import { TablePanel } from "@/components/table-panel"
import { TableSkeleton } from "@/components/table-skeleton"
import { Tag } from "@/components/tag"
import {
  networkSize,
  type Partner,
  partnerChildren,
  partnerRoots,
  partnerTypeLabel,
  representativeHref,
  usePartners,
} from "@/features/partners"
import { applyClientTable } from "@/hooks/use-client-table.hook"
import { useUrlFilter } from "@/hooks/use-url-filter.hook"
import { useUrlTableState } from "@/hooks/use-url-table-state.hook"
import { ACTIVE_FILTER_OPTIONS, useActiveFilter } from "@/lib/active-filter"
import { formatPhoneIntl } from "@/lib/format"
import { Can } from "@/lib/scopes"

const VIEW_OPTIONS = [
  { value: "lista", label: "Lista" },
  { value: "rede", label: "Rede" },
] as const

const columns: DataTableColumn<Partner>[] = [
  {
    key: "name",
    header: "Parceiro",
    sortValue: (p) => p.name,
    className: "h-[62px]",
    cell: (p) => (
      <div className="flex min-w-[170px] flex-col items-start gap-0.5">
        <span className="max-w-[240px] font-medium whitespace-normal text-text-primary">
          {p.name}
        </span>
        <span className="text-xs text-text-secondary">
          {p.code}
          {p.phone ? ` · ${formatPhoneIntl(p.phone)}` : ""}
        </span>
        {p.phone ? null : <Tag tone="alert">Sem WhatsApp</Tag>}
        {p.isActive ? null : <Tag>Inativo</Tag>}
      </div>
    ),
  },
  {
    key: "type",
    header: "Tipo",
    sortValue: (p) => partnerTypeLabel(p),
    cell: (p) => <Tag>{partnerTypeLabel(p)}</Tag>,
  },
  {
    key: "representative",
    header: "Representante",
    sortValue: (p) => p.representative?.name ?? "",
    cell: (p) =>
      p.representative ? (
        <Link
          href={representativeHref(p.representative)}
          onClick={(event) => event.stopPropagation()}
          className="text-primary hover:underline"
        >
          {p.representative.name}
        </Link>
      ) : (
        <span className="text-text-placeholder">—</span>
      ),
  },
  {
    key: "products",
    header: "Produtos",
    sortValue: (p) => p.productLines.length,
    cell: (p) =>
      p.productLines.length ? (
        <div className="flex max-w-[170px] flex-wrap gap-1">
          {p.productLines.map((line) => (
            <Tag key={line.code}>{line.name}</Tag>
          ))}
        </div>
      ) : (
        <span className="text-text-placeholder">Nenhum</span>
      ),
  },
  {
    key: "network",
    header: "Rede",
    // F30: quem mais traz parceiros, contando os aprovados pelo convite.
    sortValue: (p) => p.networkCount * 100000 + p.inviteApproved * 100 + p.inviteSignups,
    cell: (p) => (
      <div className="flex flex-col text-xs whitespace-nowrap text-text-secondary">
        <span className="text-sm font-medium text-text-primary tabular-nums">{p.networkCount}</span>
        {p.inviteSignups ? (
          <span title="Cadastros e aprovados pelo link de convite">
            {p.inviteSignups} {p.inviteSignups === 1 ? "convite" : "convites"}
          </span>
        ) : null}
        {p.inviteSignups ? (
          <span title="Cadastros pelo convite que viraram parceiros">
            {p.inviteApproved} {p.inviteApproved === 1 ? "aprovado" : "aprovados"}
          </span>
        ) : null}
      </div>
    ),
  },
  {
    key: "indications",
    header: "Indicações",
    sortValue: (p) => p.indicationsMonth * 100000 + p.indicationsTotal,
    cell: (p) => (
      <div className="flex flex-col text-xs whitespace-nowrap text-text-secondary">
        <span>
          <span className="font-medium text-text-primary tabular-nums">{p.indicationsMonth}</span>{" "}
          no mês
        </span>
        <span>{p.indicationsTotal} no total</span>
      </div>
    ),
  },
]

export default function PartnersPage() {
  const router = useRouter()
  const [situacao, setSituacao] = useActiveFilter()
  const { data: partners, isLoading, error } = usePartners(situacao)
  const { state, setSearch, toggleSort, setPage } = useUrlTableState({ sortKey: "name" })
  const [view, setView] = useUrlFilter("visao", "lista")
  const [creditamosInvite, setCreditamosInvite] = useState(false)
  const [type, setType] = useUrlFilter("tipo")
  const [representative, setRepresentative] = useUrlFilter("representante")
  const [product, setProduct] = useUrlFilter("produto")

  const all = partners ?? []
  const typeOptions = useMemo(
    () =>
      [...new Map(all.filter((p) => p.type).map((p) => [p.type?.code, partnerTypeLabel(p)]))]
        .map(([value, label]) => ({ value: value as string, label }))
        .sort((a, b) => a.label.localeCompare(b.label, "pt-BR")),
    [all],
  )
  const representativeOptions = useMemo(
    () =>
      [
        ...new Map(
          all
            .filter((p) => p.representative)
            .map((p) => [p.representative?.id, p.representative?.name]),
        ),
      ]
        .map(([value, label]) => ({ value: value as string, label: label as string }))
        .sort((a, b) => a.label.localeCompare(b.label, "pt-BR")),
    [all],
  )
  const productOptions = useMemo(
    () =>
      [...new Map(all.flatMap((p) => p.productLines).map((l) => [l.code, l.name]))]
        .map(([value, label]) => ({ value, label }))
        .sort((a, b) => a.value.localeCompare(b.value, "pt-BR", { numeric: true })),
    [all],
  )

  const items = all.filter(
    (p) =>
      (!type || p.type?.code === type) &&
      (!representative || p.representative?.id === representative) &&
      (!product || p.productLines.some((line) => line.code === product)),
  )
  const { rows, totalItems, totalPages, page, pageSize } = applyClientTable({
    items,
    state,
    searchText: (p) =>
      [
        p.name,
        p.code,
        p.documentNumber,
        p.phone ?? "",
        p.email ?? "",
        p.representative?.name ?? "",
      ].join(" "),
    getSortValue: columnSortValues(columns),
    defaultSortKey: "name",
    pageSize: 10,
  })

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Parceiros"
        description="Quem indica clientes: representantes, consultores, lojistas e os demais tipos, com a rede de cada um."
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" onClick={() => setCreditamosInvite(true)}>
              <LinkIcon />
              Convite da Creditamos
            </Button>
            <Can scope="clients:create">
              <Link href="/clients/new?parceiro=1">
                <Button>+ Novo parceiro</Button>
              </Link>
            </Can>
          </div>
        }
      />

      <SegmentedControl
        options={[...VIEW_OPTIONS]}
        value={view === "rede" ? "rede" : "lista"}
        onValueChange={setView}
        aria-label="Visão"
        className="self-start"
      />

      {view === "rede" ? (
        <NetworkView partners={all} loading={isLoading} error={error} />
      ) : (
        <TablePanel
          toolbar={
            <>
              <SearchInput
                value={state.search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar por nome, documento ou telefone"
                containerClassName="max-w-[360px]"
              />
              <FilterSelect
                label="Tipo"
                value={type}
                options={typeOptions}
                onValueChange={setType}
              />
              <FilterSelect
                label="Representante"
                value={representative}
                options={representativeOptions}
                onValueChange={setRepresentative}
              />
              <FilterSelect
                label="Produto"
                value={product}
                options={productOptions}
                onValueChange={setProduct}
              />
              <SegmentedControl
                options={ACTIVE_FILTER_OPTIONS}
                value={situacao}
                onValueChange={setSituacao}
                aria-label="Filtrar por status"
              />
            </>
          }
          footer={
            <Pagination
              page={page}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          }
        >
          {isLoading ? (
            <TableSkeleton />
          ) : error ? (
            <ErrorNote>Não foi possível carregar os parceiros. {error.message}</ErrorNote>
          ) : all.length === 0 ? (
            <EmptyState
              icon={<UsersIcon className="size-5" />}
              title="Nenhum parceiro encontrado"
              description="Parceiros são clientes com a classificação 2 · Parceiro."
            />
          ) : rows.length === 0 ? (
            <EmptyState
              icon={<SearchIcon className="size-5" />}
              title="Nenhum resultado encontrado"
              description="Nenhum parceiro corresponde à busca ou aos filtros escolhidos."
            />
          ) : (
            <DataTable
              hideActions
              columns={columns}
              rows={rows}
              getRowId={(p) => p.id}
              onRowClick={(p) => router.push(`/partners/${p.id}`)}
              sortKey={state.sortKey}
              sortDirection={state.sortDirection}
              onSortChange={(column) => toggleSort(column.key)}
            />
          )}
        </TablePanel>
      )}

      <Dialog open={creditamosInvite} onOpenChange={setCreditamosInvite}>
        <Dialog.Content showCloseButton className="max-w-xl">
          <Dialog.Header>
            <Dialog.Title>Convite da Creditamos</Dialog.Title>
            <Dialog.Description>
              Link para a Creditamos convidar novos parceiros. Quem se cadastra chega em Contatos
              sem representante, e a equipe escolhe um na aprovação, se quiser.
            </Dialog.Description>
          </Dialog.Header>
          <Dialog.Body>
            {creditamosInvite ? (
              <PartnerInvite partnerId={null} inviterName={null} variant="compact" />
            ) : null}
          </Dialog.Body>
        </Dialog.Content>
      </Dialog>
    </div>
  )
}

/** F29: cada representante com os parceiros abaixo dele, em árvore. */
function NetworkView({
  partners,
  loading,
  error,
}: {
  partners: Partner[]
  loading: boolean
  error: Error | null
}) {
  const [open, setOpen] = useState<Set<string>>(new Set())
  const [query, setQuery] = useState("")
  const children = useMemo(() => partnerChildren(partners), [partners])
  const roots = useMemo(() => {
    const base = partnerRoots(partners)
    // Quem só aparece num laço (A representa B e B representa A) também vira raiz.
    const reached = new Set<string>()
    const visit = (id: string) => {
      if (reached.has(id)) return
      reached.add(id)
      for (const child of children.get(id) ?? []) visit(child.id)
    }
    for (const root of base) visit(root.id)
    return [...base, ...partners.filter((p) => !reached.has(p.id))]
  }, [partners, children])
  const withNetwork = roots.filter((p) => children.has(p.id))
  const alone = roots.length - withNetwork.length

  // F45: busca na rede. Fica quem casa com o texto e o caminho até ele, aberto.
  const searching = normalizeSearch(query).length > 0
  const hits = useMemo(() => {
    const needle = normalizeSearch(query)
    const digits = query.replace(/\D/g, "")
    if (!needle) return new Set<string>()
    return new Set(
      partners
        .filter((p) => {
          const text = normalizeSearch([p.name, p.code, p.documentNumber, p.phone ?? ""].join(" "))
          const numbers = `${p.documentNumber}${p.phone ?? ""}`.replace(/\D/g, "")
          return text.includes(needle) || (digits.length >= 3 && numbers.includes(digits))
        })
        .map((p) => p.id),
    )
  }, [partners, query])
  const onPath = useMemo(() => {
    const result = new Set<string>()
    if (!searching) return result
    const walk = (id: string, path: Set<string>): boolean => {
      if (path.has(id)) return false
      const next = new Set(path).add(id)
      let found = hits.has(id)
      for (const child of children.get(id) ?? []) if (walk(child.id, next)) found = true
      if (found) result.add(id)
      return found
    }
    for (const root of roots) walk(root.id, new Set())
    return result
  }, [searching, hits, children, roots])
  const visibleRoots = searching ? roots.filter((p) => onPath.has(p.id)) : withNetwork

  if (loading) return <TableSkeleton />
  if (error) return <ErrorNote>Não foi possível carregar a rede. {error.message}</ErrorNote>

  const toggle = (id: string) =>
    setOpen((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const renderNode = (partner: Partner, depth: number, path: Set<string>) => {
    const allKids = path.has(partner.id) ? [] : (children.get(partner.id) ?? [])
    const kids = searching ? allKids.filter((kid) => onPath.has(kid.id)) : allKids
    const expanded = searching ? kids.length > 0 : open.has(partner.id)
    const total = networkSize(partner.id, children)
    const nextPath = new Set(path).add(partner.id)
    return (
      <li key={`${depth}-${partner.id}`}>
        <div
          className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md py-2 pr-2 hover:bg-muted/50"
          style={{ paddingLeft: `${depth * 24 + 8}px` }}
        >
          {kids.length ? (
            <button
              type="button"
              onClick={() => toggle(partner.id)}
              aria-expanded={expanded}
              aria-label={expanded ? `Recolher ${partner.name}` : `Abrir a rede de ${partner.name}`}
              className="rounded p-0.5 text-text-secondary hover:bg-muted"
            >
              {expanded ? (
                <ChevronDownIcon className="size-4" />
              ) : (
                <ChevronRightIcon className="size-4" />
              )}
            </button>
          ) : (
            <span className="inline-block size-5" />
          )}
          <Link
            href={`/partners/${partner.id}`}
            className={`font-medium text-text-primary hover:underline ${
              searching && hits.has(partner.id) ? "rounded bg-[#e9f3dc] px-1" : ""
            }`}
          >
            {partner.name}
          </Link>
          <Tag>{partnerTypeLabel(partner)}</Tag>
          <span className="flex basis-full flex-wrap gap-x-4 pl-7 text-xs text-text-secondary sm:ml-auto sm:basis-auto sm:pl-0">
            {allKids.length ? (
              <span>
                {allKids.length} direto{allKids.length === 1 ? "" : "s"}
                {total > allKids.length ? `, ${total} na rede` : ""}
              </span>
            ) : null}
            <span>{partner.indicationsMonth} indicações no mês</span>
          </span>
        </div>
        {expanded && kids.length ? (
          <ul>{kids.map((kid) => renderNode(kid, depth + 1, nextPath))}</ul>
        ) : null}
      </li>
    )
  }

  return (
    <TablePanel
      toolbar={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <SearchInput
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar na rede por nome, documento ou telefone"
            containerClassName="max-w-[360px]"
            aria-label="Buscar na rede"
          />
          <p className="text-sm text-text-secondary">
            {searching
              ? `${hits.size} parceiro${hits.size === 1 ? "" : "s"} encontrado${hits.size === 1 ? "" : "s"}`
              : `${withNetwork.length} parceiro${withNetwork.length === 1 ? "" : "s"} com rede${
                  alone ? ` · ${alone} sem representante e sem rede (veja na Lista)` : ""
                }`}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOpen(new Set(children.keys()))}
              disabled={children.size === 0}
            >
              Abrir tudo
            </Button>
            <Button variant="outline" size="sm" onClick={() => setOpen(new Set())}>
              Recolher tudo
            </Button>
          </div>
        </div>
      }
    >
      {searching && visibleRoots.length === 0 ? (
        <EmptyState
          icon={<SearchIcon className="size-5" />}
          title="Nenhum resultado encontrado"
          description="Nenhum parceiro da rede corresponde à busca."
        />
      ) : visibleRoots.length === 0 ? (
        <EmptyState
          icon={<UsersIcon className="size-5" />}
          title="Nenhuma rede ainda"
          description="Quando um parceiro tiver outros parceiros ligados a ele como representante, a rede aparece aqui."
        />
      ) : (
        <ul className="p-2">{visibleRoots.map((root) => renderNode(root, 0, new Set()))}</ul>
      )}
    </TablePanel>
  )
}

/** Busca sem acento e sem diferença de maiúsculas. */
function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
}
