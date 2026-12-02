"use client"

import { cn } from "cn"
import { ChevronDownIcon, ImageIcon, LogOutIcon, SearchIcon, Trash2Icon } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { SidebarTrigger } from "@/components/SidebarPrimitives/sidebar-trigger"
import { useWhatsappStatus } from "@/features/whatsapp"
import { useAuth } from "@/providers/auth.provider"

function initialsOf(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
}

function WhatsappIndicator() {
  const { data, isLoading } = useWhatsappStatus()
  if (isLoading) return null

  if (data?.connectionStatus === "open") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-primary">
        <span className="size-1.5 rounded-full bg-status-approved-fg" />
        WhatsApp
      </span>
    )
  }

  return (
    <span className="inline-flex h-[26px] items-center gap-1.5 rounded-full bg-status-awaiting-bg px-2.5 text-xs font-semibold text-status-awaiting-fg">
      <span className="size-1.5 rounded-full bg-status-awaiting-fg" />
      WhatsApp desconectado
    </span>
  )
}

function UserMenu() {
  const auth = useAuth()
  const [open, setOpen] = useState(false)
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", close)
    return () => document.removeEventListener("mousedown", close)
  }, [open])

  if (!auth.admin) return null
  const { name, roleNames, avatarUrl } = auth.admin

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    setAvatarError(null)
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setAvatarError("Use uma imagem JPG, PNG ou WEBP.")
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setAvatarError("A imagem deve ter até 2 MB.")
      return
    }
    setUploading(true)
    try {
      await auth.uploadAvatar(file)
      setOpen(false)
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : "Não foi possível enviar a foto.")
    } finally {
      setUploading(false)
    }
  }

  return (
    <div ref={ref} className="relative flex items-center gap-[15px]">
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt=""
          className="size-11 shrink-0 rounded-full object-cover"
          onError={() => setAvatarError("Não foi possível carregar a foto.")}
        />
      ) : (
        <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-bg-subtle text-sm font-bold text-text-strong">
          {initialsOf(name)}
        </div>
      )}
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(event) => {
          void handleFile(event.target.files?.[0])
          event.target.value = ""
        }}
      />
      <div className="leading-tight">
        <p className="text-sm font-bold text-text-strong">{name}</p>
        <p className="mt-1 text-xs font-semibold text-text-muted">{roleNames.join(", ")}</p>
      </div>
      <button
        type="button"
        aria-label="Abrir menu do usuário"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="ml-[27px] flex size-[18px] items-center justify-center rounded-full border border-[#5c5c5c]/60 text-[#565656]"
      >
        <ChevronDownIcon className="size-3" />
      </button>
      {open ? (
        <div className="absolute top-full right-0 z-30 mt-2 w-52 rounded-lg border border-border-subtle bg-white p-1 shadow-lg">
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-text-primary hover:bg-bg-subtle disabled:opacity-50"
          >
            <ImageIcon className="size-4" />
            {uploading ? "Enviando..." : "Trocar foto"}
          </button>
          {avatarUrl ? (
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                void auth.removeAvatar()
              }}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-text-primary hover:bg-bg-subtle"
            >
              <Trash2Icon className="size-4" />
              Remover foto
            </button>
          ) : null}
          {avatarError ? (
            <p className="px-3 py-1.5 text-xs text-status-rejected-fg">{avatarError}</p>
          ) : null}
          <div className="my-1 h-px bg-border-subtle" />
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              if (!auth.loading) void auth.logout()
            }}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-text-primary hover:bg-bg-subtle"
          >
            <LogOutIcon className="size-4" />
            Sair
          </button>
        </div>
      ) : null}
    </div>
  )
}

interface TopBarProps {
  className?: string
}

/** Figma: Painel Creditamos › Top Bar (70 px). */
export function TopBar({ className }: TopBarProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-20 flex h-[70px] shrink-0 items-center gap-4 bg-white pr-[52px] pl-[51px]",
        className,
      )}
    >
      <SidebarTrigger className="md:hidden" />
      <label className="relative hidden w-[371px] sm:block">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-text-secondary" />
        <input
          type="search"
          placeholder="Buscar"
          className="h-[38px] w-full rounded-[19px] border border-border-default bg-bg-subtle pr-4 pl-11 text-sm text-text-primary outline-none placeholder:text-text-placeholder focus:border-brand-primary"
        />
      </label>
      <div className="ml-auto flex items-center gap-6">
        <WhatsappIndicator />
        <UserMenu />
      </div>
    </header>
  )
}
