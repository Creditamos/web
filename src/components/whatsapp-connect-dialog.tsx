"use client"

import { cn } from "cn"
import { RefreshCwIcon } from "lucide-react"
import { QRCodeSVG } from "qrcode.react"
import { useCallback, useEffect, useRef, useState } from "react"

import { Button } from "@/components/button"
import { Dialog } from "@/components/Dialog"
import { useRegenerateQrcode, useWhatsappStatus } from "@/features/whatsapp"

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
  const { data } = useWhatsappStatus()
  const regenerateMutation = useRegenerateQrcode()
  const [now, setNow] = useState(() => Date.now())
  const wasOpenRef = useRef(false)
  // Guarda o último QR para mostrá-lo esmaecido quando vencer (a API devolve `null`).
  const lastQrcodeRef = useRef<string | null>(null)

  const status = data?.connectionStatus
  const liveQrcode = isValidQrcode(data?.qrcode) ? data.qrcode : null
  if (liveQrcode) lastQrcodeRef.current = liveQrcode
  const expiresAt = data?.qrcodeExpiresAt ? new Date(data.qrcodeExpiresAt).getTime() : null
  // A validade vem da API (P20): o painel só conta o tempo até `qrcodeExpiresAt`.
  const secondsLeft = expiresAt === null ? null : Math.max(0, Math.ceil((expiresAt - now) / 1000))
  const expired = Boolean(data?.qrcodeExpired) || secondsLeft === 0
  const regenerating = regenerateMutation.isPending
  // Gerando um código novo: esconde o QR atual (que vai deixar de valer) até o novo chegar.
  const qrcode = regenerating ? null : (liveQrcode ?? (expired ? lastQrcodeRef.current : null))

  const regenerate = useCallback(() => {
    regenerateMutation.mutate()
  }, [regenerateMutation])

  // Relógio da contagem regressiva enquanto o modal está aberto e aguardando leitura.
  useEffect(() => {
    if (!open || status === "open") return
    setNow(Date.now())
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [open, status])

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
            {expired && !connected && !regenerating ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/40">
                <p className="text-sm font-medium text-text-primary">O código expirou</p>
                <Button
                  variant="outline"
                  onClick={regenerate}
                  disabled={regenerateMutation.isPending}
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
                {regenerating || secondsLeft === null
                  ? "Gerando código..."
                  : `O código expira em ${formatCountdown(secondsLeft)}`}
                {regenerating ? null : (
                  <>
                    {" · "}
                    {/* Com código válido na tela, "Atualizar QR code". O "Gerar novo código"
                        do Figma fica no estado expirado, quando não há código válido. */}
                    <button
                      type="button"
                      onClick={regenerate}
                      className="font-semibold text-brand-secondary underline underline-offset-2"
                    >
                      Atualizar QR code
                    </button>
                  </>
                )}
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
