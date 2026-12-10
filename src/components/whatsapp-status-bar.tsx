"use client"

import { cn } from "cn"
import { MessageCircleIcon, TriangleAlertIcon } from "lucide-react"

import { Button } from "@/components/button"
import { Skeleton } from "@/components/skeleton"
import { useWhatsappStatus } from "@/features/whatsapp"
import { formatPhoneIntl } from "@/lib/format"

interface WhatsappStatusBarProps {
  /** Desconectado: abre o modal de pareamento (QR code). Sem ele, o botão some. */
  onConnect?: () => void
  /** Conectado: abre o modal "WhatsApp conectado" (número, teste e desconectar). Sem ele, o botão some. */
  onManage?: () => void
  className?: string
}

/** Figma: Status Bar/WhatsApp — amarela quando desconectado, branca quando conectado. */
export function WhatsappStatusBar({ onConnect, onManage, className }: WhatsappStatusBarProps) {
  const { data, isLoading } = useWhatsappStatus()

  if (isLoading) return <Skeleton className={cn("h-16 w-full rounded-[14px]", className)} />

  const status = data?.connectionStatus

  if (status === "open") {
    return (
      <section
        className={cn(
          "flex min-h-16 flex-wrap items-center gap-x-3 gap-y-2 rounded-[14px] border border-border-default bg-white py-3 pr-3 pl-4",
          className,
        )}
      >
        <MessageCircleIcon className="size-5 text-status-approved-fg" aria-hidden />
        <h2 className="text-base font-semibold text-text-primary">WhatsApp</h2>
        <p className="text-sm text-text-secondary">
          Canal de mensagens aos clientes
          {data?.phoneNumber ? (
            <>
              {" · "}
              <span className="font-medium text-text-primary tabular-nums">
                {formatPhoneIntl(data.phoneNumber)}
              </span>
            </>
          ) : null}
        </p>
        <div className="ml-auto flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-status-approved-fg">
            <span className="size-1.5 rounded-full bg-status-approved-fg" />
            Conectado
          </span>
          {onManage ? (
            <Button
              variant="outline"
              onClick={onManage}
              className="h-10 rounded-[8px] border-border-default bg-white px-[18px] font-semibold text-text-primary"
            >
              Gerenciar
            </Button>
          ) : null}
        </div>
      </section>
    )
  }

  return (
    <section
      className={cn(
        "flex min-h-16 flex-wrap items-center gap-x-3 gap-y-2 rounded-[14px] bg-status-awaiting-bg py-3 pr-3 pl-4",
        className,
      )}
    >
      <TriangleAlertIcon className="size-5 text-status-awaiting-fg" aria-hidden />
      <h2 className="text-base font-semibold text-status-awaiting-fg">WhatsApp desconectado</h2>
      <p className="text-sm text-text-secondary">
        As mensagens aos clientes estão pausadas até o aparelho ser conectado.
      </p>
      <div className="ml-auto flex items-center gap-4">
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-status-awaiting-fg">
          <span className="size-1.5 rounded-full bg-status-awaiting-fg" />
          {status === "connecting" ? "Reconectando" : "Desconectado"}
        </span>
        {onConnect ? (
          <Button
            variant="outline"
            onClick={onConnect}
            className="h-10 rounded-[8px] border-border-default bg-white px-[18px] font-semibold text-text-primary"
          >
            Conectar
          </Button>
        ) : null}
      </div>
    </section>
  )
}
