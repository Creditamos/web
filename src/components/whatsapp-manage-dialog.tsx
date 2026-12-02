"use client"

import { cn } from "cn"
import { MessageCircleIcon, SendIcon, SmartphoneIcon } from "lucide-react"
import { useEffect, useState } from "react"

import { Alert } from "@/components/alert"
import { Button } from "@/components/button"
import { Dialog } from "@/components/Dialog"
import { useLogoutWhatsapp, useSendTestMessage, useWhatsappStatus } from "@/features/whatsapp"
import { formatPhoneIntl } from "@/lib/format"

interface WhatsappManageDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Chamado depois de desconectar (para mostrar o toast). */
  onDisconnected: () => void
}

/**
 * C18: modal do WhatsApp **conectado**. Mostra qual aparelho envia as mensagens,
 * permite testar o envio e desconectar (com confirmação no próprio modal).
 * O pareamento por QR code fica só no `WhatsappConnectDialog`.
 */
export function WhatsappManageDialog({
  open,
  onOpenChange,
  onDisconnected,
}: WhatsappManageDialogProps) {
  const { data } = useWhatsappStatus()
  const testMessage = useSendTestMessage()
  const logout = useLogoutWhatsapp()
  const [confirming, setConfirming] = useState(false)

  const phone = data?.phoneNumber ? formatPhoneIntl(data.phoneNumber) : null
  const connected = data?.connectionStatus === "open"

  // Cada abertura começa limpa: sem confirmação pendente e sem o resultado do último teste.
  const resetTest = testMessage.reset
  const resetLogout = logout.reset
  useEffect(() => {
    if (!open) return
    setConfirming(false)
    resetTest()
    resetLogout()
  }, [open, resetTest, resetLogout])

  // A conexão caiu com o modal aberto (ou o desconectar terminou): não há mais o que gerenciar.
  useEffect(() => {
    if (open && data && !connected && !logout.isPending) onOpenChange(false)
  }, [open, data, connected, logout.isPending, onOpenChange])

  const disconnect = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        onOpenChange(false)
        onDisconnected()
      },
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Content className="max-w-[560px]">
        <Dialog.Header>
          <Dialog.Title>
            {confirming ? "Desconectar o WhatsApp?" : "WhatsApp conectado"}
          </Dialog.Title>
          <Dialog.Description>
            {confirming
              ? "As mensagens aos clientes ficam pausadas até um aparelho ser conectado de novo."
              : "As mensagens aos clientes saem por este aparelho."}
          </Dialog.Description>
        </Dialog.Header>

        <Dialog.Body className="flex flex-col gap-5">
          <div className="flex items-center gap-4 rounded-[12px] border border-border-subtle p-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-status-approved-bg">
              <SmartphoneIcon className="size-5 text-status-approved-fg" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold text-text-primary tabular-nums">
                {phone ?? "Número não informado"}
              </p>
              <p className="truncate text-sm text-text-secondary">
                {data?.profileName ? `${data.profileName} · ` : ""}WhatsApp do canal de clientes
              </p>
            </div>
            <StatusDot className="shrink-0">Conectado</StatusDot>
          </div>

          {confirming ? (
            <p className="text-sm text-text-primary">
              A sessão do aparelho{phone ? ` ${phone}` : ""} será encerrada. Para voltar a enviar
              mensagens, clique em <strong>Conectar</strong> no Painel e leia o QR code com o
              celular.
            </p>
          ) : (
            <>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-text-primary">Testar o envio</p>
                  <p className="text-sm text-text-secondary">
                    Manda uma mensagem para o próprio número conectado.
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => testMessage.mutate()}
                  disabled={testMessage.isPending || !data?.phoneNumber}
                  className="h-10 shrink-0 rounded-[8px] border-border-default bg-white font-semibold text-text-primary"
                >
                  <SendIcon className="size-4" aria-hidden />
                  {testMessage.isPending ? "Enviando..." : "Enviar mensagem de teste"}
                </Button>
              </div>

              {testMessage.isSuccess ? (
                <Alert tone="success" title="Mensagem de teste enviada">
                  Confira no WhatsApp do aparelho a conversa com o próprio número.
                </Alert>
              ) : null}
              {testMessage.isError ? (
                <Alert tone="warning" title="A mensagem não foi enviada">
                  {testMessage.error.message}
                </Alert>
              ) : null}

              <p className="flex gap-2 text-sm text-text-secondary">
                <MessageCircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
                Para trocar de aparelho, desconecte e leia o QR code com o novo celular.
              </p>
            </>
          )}

          {logout.isError ? (
            <Alert tone="warning" title="Não foi possível desconectar">
              {logout.error.message}
            </Alert>
          ) : null}
        </Dialog.Body>

        <Dialog.Footer className="sm:justify-between">
          {confirming ? (
            <>
              <Button
                variant="outline"
                onClick={() => setConfirming(false)}
                disabled={logout.isPending}
                className="rounded-[8px] border-border-default bg-white font-semibold text-text-primary"
              >
                Cancelar
              </Button>
              <Button
                onClick={disconnect}
                disabled={logout.isPending}
                className="rounded-[8px] bg-status-rejected-fg font-semibold text-white hover:bg-status-rejected-fg/90"
              >
                {logout.isPending ? "Desconectando..." : "Desconectar"}
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                onClick={() => setConfirming(true)}
                className="rounded-[8px] font-semibold text-status-rejected-fg hover:bg-status-rejected-bg hover:text-status-rejected-fg"
              >
                Desconectar
              </Button>
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="rounded-[8px] border-border-default bg-white font-semibold text-text-primary"
              >
                Fechar
              </Button>
            </>
          )}
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  )
}

function StatusDot({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <p
      className={cn(
        "inline-flex items-center gap-1.5 text-sm font-semibold text-status-approved-fg",
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-status-approved-fg" />
      {children}
    </p>
  )
}
