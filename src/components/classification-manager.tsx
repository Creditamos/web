"use client"

import { cn } from "cn"
import { ChevronDownIcon, ChevronRightIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/button"
import { ClassificationDialog } from "@/components/classification-dialog"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { EmptyState } from "@/components/empty-state"
import { ErrorNote } from "@/components/error-note"
import { Loading } from "@/components/loading"
import { Tag } from "@/components/tag"
import {
  useClientClassifications,
  useCreateClassification,
  useDeleteClassification,
  useUpdateClassification,
} from "@/features/clients"
import { Can, useHasScope } from "@/lib/scopes"

type PersonType = "INDIVIDUAL" | "CORPORATE"
type ParentKind = "class" | "group"
type ChildKind = "subclass" | "subgroup"
type Kind = ParentKind | ChildKind

/** Rótulos de cada tipo, para títulos e botões ("Nova classe", "Editar subgrupo"…). */
const KIND_LABEL: Record<Kind, { singular: string; novo: string }> = {
  class: { singular: "classe", novo: "Nova classe" },
  subclass: { singular: "subclasse", novo: "Nova subclasse" },
  group: { singular: "grupo", novo: "Novo grupo" },
  subgroup: { singular: "subgrupo", novo: "Novo subgrupo" },
}

/** Classes e subclasses dizem se valem para PF/PJ; grupos e subgrupos não. */
const HAS_PERSON_TYPES: Record<Kind, boolean> = {
  class: true,
  subclass: true,
  group: false,
  subgroup: false,
}

type EditableNode = NodeItem & { allowedPersonTypes?: PersonType[] }

/** O que o modal de classificação está fazendo agora. */
type DialogState =
  | { mode: "create"; kind: Kind; parent?: NodeItem }
  | { mode: "edit"; kind: Kind; node: EditableNode }

// ---------- ações de linha (editar / excluir) ----------

function RowActions({
  onEdit,
  onDelete,
  className,
}: {
  onEdit: () => void
  onDelete: () => void
  className?: string
}) {
  // P41: editar e excluir classificações exige clients:update.
  const canEdit = useHasScope()("clients:update")
  if (!canEdit) return null
  return (
    <div className={cn("flex items-center gap-1", className)}>
      <Button
        size="icon-xs"
        variant="ghost"
        aria-label="Editar"
        onClick={onEdit}
        className="text-text-muted"
      >
        <PencilIcon className="size-4" />
      </Button>
      <Button
        size="icon-xs"
        variant="ghost"
        aria-label="Excluir"
        onClick={onDelete}
        className="text-text-muted"
      >
        <Trash2Icon className="size-4" />
      </Button>
    </div>
  )
}

// ---------- accordion (classe ou grupo) ----------

interface NodeItem {
  id: string
  code: string
  name: string
}

interface AccordionNodeProps {
  parentKind: ParentKind
  item: EditableNode
  childNodes: EditableNode[]
  defaultOpen?: boolean
  onOpenDialog: (state: DialogState) => void
}

const CHILD: Record<
  ParentKind,
  { kind: ChildKind; singular: string; plural: string; none: string; create: string }
> = {
  class: {
    kind: "subclass",
    singular: "subclasse",
    plural: "subclasses",
    none: "Sem subclasses",
    create: "+ Nova subclasse",
  },
  group: {
    kind: "subgroup",
    singular: "subgrupo",
    plural: "subgrupos",
    none: "Sem subgrupos",
    create: "+ Novo subgrupo",
  },
}

/** Figma T13: Accordion/Classe + Subclasse / 1.x + "Nova subclasse". */
function AccordionNode({
  parentKind,
  item,
  childNodes,
  defaultOpen = false,
  onOpenDialog,
}: AccordionNodeProps) {
  const deleteClassification = useDeleteClassification()
  const [open, setOpen] = useState(defaultOpen)
  const [deleting, setDeleting] = useState<{ kind: Kind; node: NodeItem } | null>(null)
  const child = CHILD[parentKind]

  return (
    <div className="overflow-hidden rounded-[12px] border border-border-subtle bg-white">
      {/* Cabeçalho da classe */}
      <div className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 sm:flex-nowrap sm:px-6 sm:py-0">
        <button
          type="button"
          aria-expanded={open}
          aria-label={open ? "Recolher" : "Expandir"}
          onClick={() => setOpen((value) => !value)}
          className="-mr-[3px] flex size-4 items-center justify-center rounded text-text-secondary hover:bg-bg-subtle"
        >
          {open ? <ChevronDownIcon className="size-4" /> : <ChevronRightIcon className="size-4" />}
        </button>
        <span className="w-6 text-sm text-text-secondary">{item.code}</span>
        <span className="min-w-0 flex-1 text-base font-medium text-text-primary sm:flex-none">
          {item.name}
        </span>
        {/* No celular, tipos e contagem descem para uma 2ª linha, alinhada ao nome. */}
        <div className="order-last flex basis-full items-center gap-2 pl-[52px] sm:order-none sm:basis-auto sm:flex-1 sm:gap-3 sm:pl-0">
          {item.allowedPersonTypes?.map((personType) => (
            <Tag key={personType}>{personType === "INDIVIDUAL" ? "PF" : "PJ"}</Tag>
          ))}
          <span className="ml-auto text-sm text-text-secondary">
            {childNodes.length === 0
              ? child.none
              : `${childNodes.length} ${childNodes.length === 1 ? child.singular : child.plural}`}
          </span>
        </div>
        <RowActions
          onEdit={() => onOpenDialog({ mode: "edit", kind: parentKind, node: item })}
          onDelete={() => setDeleting({ kind: parentKind, node: item })}
        />
      </div>

      {/* Subclasses */}
      {open ? (
        <div className="border-t border-border-subtle">
          {childNodes.map((node) => (
            <div
              key={node.id}
              className="group/sub flex min-h-11 items-center gap-3 border-b border-border-subtle pr-2 pl-10 hover:bg-bg-subtle/60 sm:pr-6 sm:pl-14"
            >
              <span className="w-[41px] text-sm text-text-secondary">{node.code}</span>
              <span className="min-w-0 flex-1 text-sm text-text-primary">{node.name}</span>
              <RowActions
                className="ml-auto shrink-0 transition-opacity focus-within:opacity-100 group-hover/sub:opacity-100 [@media(hover:hover)]:opacity-0"
                onEdit={() => onOpenDialog({ mode: "edit", kind: child.kind, node })}
                onDelete={() => setDeleting({ kind: child.kind, node })}
              />
            </div>
          ))}
          <Can scope="clients:update">
            <div className="flex min-h-11 items-center pr-4 pl-10 sm:pr-6 sm:pl-14">
              <button
                type="button"
                onClick={() => onOpenDialog({ mode: "create", kind: child.kind, parent: item })}
                className="text-sm font-semibold text-brand-secondary underline underline-offset-2"
              >
                {child.create}
              </button>
            </div>
          </Can>
        </div>
      ) : null}

      {deleting ? (
        <ConfirmDialog
          open
          onOpenChange={(next) => (next ? undefined : setDeleting(null))}
          title={`Excluir ${KIND_LABEL[deleting.kind].singular}?`}
          description={`“${deleting.node.name}” deixará de aparecer nas classificações e não poderá ser selecionado em novos cadastros. Só é possível excluir se nenhum cliente ativo estiver nela.`}
          confirmLabel="Excluir"
          destructive
          onConfirm={async () => {
            // Com clientes ativos a API recusa (P50) e a mensagem aparece no próprio modal.
            await deleteClassification.mutateAsync({ kind: deleting.kind, id: deleting.node.id })
            setDeleting(null)
          }}
        />
      ) : null}
    </div>
  )
}

// ---------- modal de criar / editar ----------

function dialogCopy(state: DialogState): {
  title: string
  description: string
  submitLabel: string
} {
  const label = KIND_LABEL[state.kind]
  if (state.mode === "edit") {
    return {
      title: `Editar ${label.singular}`,
      description: `Altere o código, o nome${HAS_PERSON_TYPES[state.kind] ? " e os tipos de cliente" : ""}.`,
      submitLabel: "Salvar alterações",
    }
  }
  return {
    title: label.novo,
    description: state.parent
      ? `Dentro de “${state.parent.code} · ${state.parent.name}”.`
      : `Cadastre ${state.kind === "class" ? "uma classe" : "um grupo"} para segmentar os clientes.`,
    submitLabel: `Criar ${label.singular}`,
  }
}

// ---------- abas ----------

interface ClassificationManagerProps {
  tab: ParentKind
  /** Abre o modal de nova classe/grupo (botão do cabeçalho). */
  creating: boolean
  onCreatingChange: (creating: boolean) => void
}

const TAB_COPY: Record<
  ParentKind,
  { description: string; emptyTitle: string; emptyDescription: string }
> = {
  class: {
    description:
      "Classes de clientes segmentam o perfil do cliente (ex.: servidor público, aposentado).",
    emptyTitle: "Nenhuma classe cadastrada",
    emptyDescription: "Classes segmentam o perfil do cliente, como servidor público ou aposentado.",
  },
  group: {
    description: "Grupos de clientes agrupam estruturas organizacionais (ex.: grupos econômicos).",
    emptyTitle: "Nenhum grupo cadastrado",
    emptyDescription: "Grupos agrupam estruturas organizacionais, como grupos econômicos.",
  },
}

export function ClassificationManager({
  tab,
  creating,
  onCreatingChange,
}: ClassificationManagerProps) {
  const { data, isLoading, error: queryError } = useClientClassifications()
  const createClassification = useCreateClassification()
  const updateClassification = useUpdateClassification()
  const [dialog, setDialog] = useState<DialogState | null>(null)

  // O botão do cabeçalho ("+ Nova classe" / "+ Novo grupo") abre o modal de criação.
  const activeDialog: DialogState | null = creating ? { mode: "create", kind: tab } : dialog
  const closeDialog = () => {
    setDialog(null)
    onCreatingChange(false)
  }

  if (isLoading) return <Loading />
  if (queryError) {
    return (
      <ErrorNote className="m-0">
        Não foi possível carregar as classificações. {queryError.message}
      </ErrorNote>
    )
  }

  const copy = TAB_COPY[tab]
  const nodes =
    tab === "class"
      ? (data?.classes ?? []).map((c) => ({ item: c as EditableNode, children: c.subclasses }))
      : (data?.groups ?? []).map((g) => ({ item: g as EditableNode, children: g.subgroups }))

  const dialogText = activeDialog ? dialogCopy(activeDialog) : null
  // Figma T13: a primeira classe com subclasses já vem aberta.
  const openIndex = nodes.findIndex(({ children }) => children.length > 0)

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-text-secondary">{copy.description}</p>
      {nodes.length === 0 ? (
        <EmptyState title={copy.emptyTitle} description={copy.emptyDescription} />
      ) : (
        nodes.map(({ item, children }, index) => (
          <AccordionNode
            key={item.id}
            parentKind={tab}
            item={item}
            childNodes={children}
            defaultOpen={index === openIndex}
            onOpenDialog={setDialog}
          />
        ))
      )}

      <ClassificationDialog
        open={activeDialog !== null}
        onOpenChange={(next) => (next ? undefined : closeDialog())}
        title={dialogText?.title ?? ""}
        description={dialogText?.description}
        submitLabel={dialogText?.submitLabel ?? "Salvar"}
        allowsPersonTypes={activeDialog ? HAS_PERSON_TYPES[activeDialog.kind] : false}
        codePlaceholder={
          activeDialog?.mode === "create" && activeDialog.parent
            ? `Ex.: ${activeDialog.parent.code}.1`
            : "Ex.: 1"
        }
        namePlaceholder={
          activeDialog?.kind === "group" || activeDialog?.kind === "subgroup"
            ? "Ex.: Grupo econômico"
            : "Ex.: Servidor público"
        }
        initial={activeDialog?.mode === "edit" ? activeDialog.node : undefined}
        onSubmit={(values) => {
          if (!activeDialog) return Promise.resolve()
          if (activeDialog.mode === "edit") {
            return updateClassification.mutateAsync({
              kind: activeDialog.kind,
              id: activeDialog.node.id,
              input: values,
            })
          }
          return createClassification.mutateAsync({
            kind: activeDialog.kind,
            ...(activeDialog.parent ? { parentId: activeDialog.parent.id } : {}),
            input: values,
          })
        }}
      />
    </div>
  )
}
