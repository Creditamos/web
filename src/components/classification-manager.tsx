"use client"

import { cn } from "cn"
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  PencilIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/button"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { EmptyState } from "@/components/empty-state"
import { ErrorNote } from "@/components/error-note"
import { Input } from "@/components/input"
import { Loading } from "@/components/loading"
import { Tag } from "@/components/tag"
import {
  type ClassificationSubmitValues,
  useClientClassifications,
  useCreateClassification,
  useDeleteClassification,
  useUpdateClassification,
} from "@/features/clients"
import { Can, useHasScope } from "@/lib/scopes"

type PersonType = "INDIVIDUAL" | "CORPORATE"
type ParentKind = "class" | "group"
type ChildKind = "subclass" | "subgroup"

const inputClass =
  "h-9 rounded-[8px] border-border-default bg-white text-sm shadow-none focus-visible:border-brand-primary focus-visible:ring-brand-primary/20"

// ---------- editor inline (criar) ----------

function InlineEditor({
  allowsPersonTypes = false,
  onCancel,
  onSubmit,
  className,
}: {
  allowsPersonTypes?: boolean
  onCancel: () => void
  onSubmit: (values: ClassificationSubmitValues) => Promise<void>
  className?: string
}) {
  const [code, setCode] = useState("")
  const [name, setName] = useState("")
  const [personTypes, setPersonTypes] = useState<PersonType[]>(["INDIVIDUAL", "CORPORATE"])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const toggle = (personType: PersonType) =>
    setPersonTypes((prev) =>
      prev.includes(personType) ? prev.filter((p) => p !== personType) : [...prev, personType],
    )

  const handleSubmit = async (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await onSubmit({
        code,
        name,
        ...(allowsPersonTypes ? { allowed_person_types: personTypes } : {}),
      })
      onCancel()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao salvar.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={cn("flex flex-wrap items-center gap-2 rounded-[10px] bg-bg-subtle p-3", className)}
    >
      <Input
        aria-label="Código"
        value={code}
        onChange={(event) => setCode(event.target.value)}
        required
        maxLength={20}
        placeholder="Código (ex.: 1.1)"
        className={cn(inputClass, "w-36")}
      />
      <Input
        aria-label="Nome"
        value={name}
        onChange={(event) => setName(event.target.value)}
        required
        maxLength={100}
        placeholder="Nome"
        className={cn(inputClass, "min-w-48 flex-1")}
      />
      {allowsPersonTypes
        ? (["INDIVIDUAL", "CORPORATE"] as const).map((personType) => (
            <button
              key={personType}
              type="button"
              aria-pressed={personTypes.includes(personType)}
              onClick={() => toggle(personType)}
              className={cn(
                "h-9 rounded-[8px] border px-3 text-xs font-semibold",
                personTypes.includes(personType)
                  ? "border-brand-primary bg-white text-text-primary"
                  : "border-border-default text-text-placeholder",
              )}
            >
              {personType === "INDIVIDUAL" ? "PF" : "PJ"}
            </button>
          ))
        : null}
      <Button type="button" variant="ghost" size="icon-sm" onClick={onCancel} aria-label="Cancelar">
        <XIcon />
      </Button>
      <Button type="submit" disabled={submitting} className="h-9">
        Salvar
      </Button>
      {error ? <p className="w-full text-sm text-status-rejected-fg">{error}</p> : null}
    </form>
  )
}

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

function EditFields({
  code,
  name,
  onSave,
  onCancel,
}: {
  code: string
  name: string
  onSave: (patch: { code: string; name: string }) => Promise<void>
  onCancel: () => void
}) {
  const [editCode, setEditCode] = useState(code)
  const [editName, setEditName] = useState(name)
  const [saving, setSaving] = useState(false)

  return (
    <div className="flex flex-1 items-center gap-2">
      <Input
        aria-label="Código"
        value={editCode}
        onChange={(e) => setEditCode(e.target.value)}
        maxLength={20}
        className={cn(inputClass, "w-24")}
      />
      <Input
        aria-label="Nome"
        value={editName}
        onChange={(e) => setEditName(e.target.value)}
        maxLength={100}
        className={cn(inputClass, "flex-1")}
      />
      <Button size="icon-xs" variant="ghost" aria-label="Cancelar" onClick={onCancel}>
        <XIcon />
      </Button>
      <Button
        size="icon-xs"
        aria-label="Salvar"
        disabled={saving}
        onClick={async () => {
          setSaving(true)
          try {
            await onSave({ code: editCode, name: editName })
          } finally {
            setSaving(false)
          }
        }}
      >
        <CheckIcon />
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
  item: NodeItem & { allowedPersonTypes?: PersonType[] }
  childNodes: NodeItem[]
  defaultOpen?: boolean
  onError: (message: string) => void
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
  onError,
}: AccordionNodeProps) {
  const createClassification = useCreateClassification()
  const updateClassification = useUpdateClassification()
  const deleteClassification = useDeleteClassification()
  const [open, setOpen] = useState(defaultOpen)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<{ kind: ParentKind | ChildKind; node: NodeItem } | null>(
    null,
  )
  const [creating, setCreating] = useState(false)
  const child = CHILD[parentKind]

  const save =
    (kind: ParentKind | ChildKind, id: string) => async (patch: { code: string; name: string }) => {
      try {
        await updateClassification.mutateAsync({ kind, id, input: patch })
        setEditingId(null)
      } catch (err) {
        onError(err instanceof Error ? err.message : "Falha ao salvar.")
      }
    }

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
        {editingId === item.id ? (
          <EditFields
            code={item.code}
            name={item.name}
            onSave={save(parentKind, item.id)}
            onCancel={() => setEditingId(null)}
          />
        ) : (
          <>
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
              onEdit={() => setEditingId(item.id)}
              onDelete={() => setDeleting({ kind: parentKind, node: item })}
            />
          </>
        )}
      </div>

      {/* Subclasses */}
      {open ? (
        <div className="border-t border-border-subtle">
          {childNodes.map((node) => (
            <div
              key={node.id}
              className="group/sub flex min-h-11 items-center gap-3 border-b border-border-subtle pr-2 pl-10 hover:bg-bg-subtle/60 sm:pr-6 sm:pl-14"
            >
              {editingId === node.id ? (
                <EditFields
                  code={node.code}
                  name={node.name}
                  onSave={save(child.kind, node.id)}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <>
                  <span className="w-[41px] text-sm text-text-secondary">{node.code}</span>
                  <span className="min-w-0 flex-1 text-sm text-text-primary">{node.name}</span>
                  <RowActions
                    className="ml-auto shrink-0 transition-opacity focus-within:opacity-100 group-hover/sub:opacity-100 [@media(hover:hover)]:opacity-0"
                    onEdit={() => setEditingId(node.id)}
                    onDelete={() => setDeleting({ kind: child.kind, node })}
                  />
                </>
              )}
            </div>
          ))}
          <div className="flex min-h-11 items-center pr-4 pl-10 sm:pr-6 sm:pl-14">
            {creating ? (
              <InlineEditor
                allowsPersonTypes={parentKind === "class"}
                className="my-2 w-full"
                onCancel={() => setCreating(false)}
                onSubmit={(values) =>
                  createClassification
                    .mutateAsync({ kind: child.kind, parentId: item.id, input: values })
                    .then(() => {})
                }
              />
            ) : (
              <Can scope="clients:update">
                <button
                  type="button"
                  onClick={() => setCreating(true)}
                  className="text-sm font-semibold text-brand-secondary underline underline-offset-2"
                >
                  {child.create}
                </button>
              </Can>
            )}
          </div>
        </div>
      ) : null}

      {deleting ? (
        <ConfirmDialog
          open
          onOpenChange={(next) => (next ? undefined : setDeleting(null))}
          title="Excluir item?"
          description={`“${deleting.node.name}” deixará de aparecer nas classificações e não poderá ser selecionado em novos cadastros.`}
          confirmLabel="Excluir"
          destructive
          onConfirm={async () => {
            try {
              await deleteClassification.mutateAsync({ kind: deleting.kind, id: deleting.node.id })
            } catch (err) {
              onError(err instanceof Error ? err.message : "Falha ao excluir.")
            } finally {
              setDeleting(null)
            }
          }}
        />
      ) : null}
    </div>
  )
}

// ---------- abas ----------

interface ClassificationManagerProps {
  tab: ParentKind
  /** Mostra o editor de nova classe/grupo no topo (botão do cabeçalho). */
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
  const [error, setError] = useState<string | null>(null)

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
      ? (data?.classes ?? []).map((c) => ({ item: c, children: c.subclasses }))
      : (data?.groups ?? []).map((g) => ({ item: g, children: g.subgroups }))

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-text-secondary">{copy.description}</p>
      {error ? <ErrorNote className="m-0">{error}</ErrorNote> : null}
      {creating ? (
        <InlineEditor
          allowsPersonTypes={tab === "class"}
          onCancel={() => onCreatingChange(false)}
          onSubmit={(values) =>
            createClassification.mutateAsync({ kind: tab, input: values }).then(() => {})
          }
        />
      ) : null}
      {nodes.length === 0 ? (
        <EmptyState title={copy.emptyTitle} description={copy.emptyDescription} />
      ) : (
        nodes.map(({ item, children }, index) => (
          <AccordionNode
            key={item.id}
            parentKind={tab}
            item={item}
            childNodes={children}
            defaultOpen={index === nodes.length - 1 && children.length > 0}
            onError={setError}
          />
        ))
      )}
    </div>
  )
}
