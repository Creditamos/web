"use client"

import { useQueryClient } from "@tanstack/react-query"
import { cn } from "cn"
import { RefreshCwIcon } from "lucide-react"
import { QRCodeSVG } from "qrcode.react"
import { useCallback, useEffect, useRef, useState } from "react"

import { Button } from "@/components/button"
import { Dialog } from "@/components/Dialog"
import { useWhatsappStatus } from "@/features/whatsapp"

/** Tempo de validade mostrado ao usuário (Figma: "O código expira em 0:45"). */
const CODE_TTL_SECONDS = 45
const MAX_QRCODE_LENGTH = 1024

const STEPS = [
  "Abra o WhatsApp no celular.",
  "Toque em Mais opções (⋮) ou Configurações e escolha Aparelhos conectados.",
  "Toque em Conectar um aparelho.",
  "Aponte a câmera para este código.",
]

function isValidQrcode(value: string | null | undefined): value is string {
  if (!value || value.length > MAX_QRCODE_LENGTH) return false
  return !value.startsWith("data:image/") && !value.startsWith("iVBOR")
}

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${String(s).padStart(2, "0")}`
}

interface WhatsappConnectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Chamado quando o aparelho conecta com o modal aberto (para mostrar o toast). */
  onConnected: () => void
}

/** Figma: Modal/Conectar WhatsApp — estados "Aguardando leitura" (T03) e "Código expirado" (T04). */
export function WhatsappConnectDialog({
  open,
  onOpenChange,
  onConnected,
}: WhatsappConnectDialogProps) {
  const queryClient = useQueryClient()
  const { data } = useWhatsappStatus()
  const [secondsLeft, setSecondsLeft] = useState(CODE_TTL_SECONDS)
  const wasOpenRef = useRef(false)

  const status = data?.connectionStatus
  const qrcode = isValidQrcode(data?.qrcode) ? data.qrcode : null
  const expired = secondsLeft <= 0

  const regenerate = useCallback(() => {
    setSecondsLeft(CODE_TTL_SECONDS)
    void queryClient.invalidateQueries({ queryKey: ["whatsapp", "status"] })
  }, [queryClient])

  // Reinicia a contagem sempre que o modal abre.
  useEffect(() => {
    if (open) setSecondsLeft(CODE_TTL_SECONDS)
  }, [open])

  // Contagem regressiva enquanto aguarda a leitura.
  useEffect(() => {
    if (!open || status === "open" || expired) return
    const timer = window.setInterval(() => setSecondsLeft((value) => value - 1), 1000)
    return () => window.clearInterval(timer)
  }, [open, status, expired])

  // Conectou com o modal aberto: fecha e avisa a página (toast).
  useEffect(() => {
    if (open && wasOpenRef.current && status === "open") {
      onOpenChange(false)
      onConnected()
    }
    wasOpenRef.current = open && status !== "open"
  }, [open, status, onOpenChange, onConnected])

  const connected = status === "open"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Content className="max-w-[640px]">
        <Dialog.Header>
          <Dialog.Title>Conectar WhatsApp</Dialog.Title>
          <Dialog.Description>
            Pareie o aparelho que envia as mensagens aos clientes.
          </Dialog.Description>
        </Dialog.Header>

        <Dialog.Body className="flex flex-col gap-7 sm:flex-row sm:items-center">
          <div className="relative flex size-52 shrink-0 items-center justify-center self-center rounded-[12px] border border-border-subtle bg-white p-3">
            {connected ? (
              <p className="text-center text-sm font-semibold text-status-approved-fg">
                Aparelho conectado
              </p>
            ) : qrcode ? (
              <QRCodeSVG
                value={qrcode}
                size={184}
                fgColor={expired ? "#e3e5ea" : "#03082a"}
                className="size-full"
                aria-label="QR code para conectar o WhatsApp"
              />
            ) : (
              <span className="flex items-center text-sm text-text-secondary">
                <RefreshCwIcon className="mr-2 size-4 animate-spin" />
                Gerando código...
              </span>
            )}
            {expired && !connected ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/40">
                <p className="text-sm font-medium text-text-primary">O código expirou</p>
                <Button
                  variant="outline"
                  onClick={regenerate}
                  className="rounded-[8px] border-border-default bg-white font-semibold text-text-primary"
                >
                  Gerar novo código
                </Button>
              </div>
            ) : null}
          </div>

          <ol className="flex flex-col gap-4">
            {STEPS.map((step, index) => (
              <li key={step} className="flex gap-3 text-sm text-text-primary">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-bg-subtle text-xs font-semibold text-text-strong">
                  {index + 1}
                </span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
        </Dialog.Body>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle px-7 py-4 text-sm">
          {connected ? (
            <StatusDot tone="approved">Conectado</StatusDot>
          ) : expired ? (
            <>
              <StatusDot tone="rejected">Código expirado</StatusDot>
              <span className="text-text-secondary">Gere um novo código para continuar.</span>
            </>
          ) : (
            <>
              <StatusDot tone="awaiting">Aguardando leitura…</StatusDot>
              <span className="text-text-secondary">
                O código expira em {formatCountdown(secondsLeft)} ·{" "}
                <button
                  type="button"
                  onClick={regenerate}
                  className="font-semibold text-brand-secondary underline underline-offset-2"
                >
                  Gerar novo código
                </button>
              </span>
            </>
          )}
        </div>
      </Dialog.Content>
    </Dialog>
  )
}

function StatusDot({
  tone,
  children,
}: {
  tone: "awaiting" | "rejected" | "approved"
  children: React.ReactNode
}) {
  const color = {
    awaiting: "text-status-awaiting-fg [&>span]:bg-status-awaiting-fg",
    rejected: "text-status-rejected-fg [&>span]:bg-status-rejected-fg",
    approved: "text-status-approved-fg [&>span]:bg-status-approved-fg",
  }[tone]
  return (
    <p className={cn("inline-flex items-center gap-2 font-semibold", color)}>
      <span className="size-2 rounded-full" />
      {children}
    </p>
  )
}
