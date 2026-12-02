import { type UseMutationResult, useMutation } from "@tanstack/react-query"
import { api } from "@/lib/axios"

interface SendTestMessageResult {
  sent: true
  phoneNumber: string
}

function sendTestMessage(): Promise<SendTestMessageResult> {
  return api.post<SendTestMessageResult>("/whatsapp/status/test-message").then((res) => res.data)
}

export type SendTestMessageMutationResult = UseMutationResult<SendTestMessageResult, Error, void>

/** "Enviar mensagem de teste": a API manda um texto para o próprio número conectado. */
export function useSendTestMessage(): SendTestMessageMutationResult {
  return useMutation({ mutationFn: sendTestMessage })
}
