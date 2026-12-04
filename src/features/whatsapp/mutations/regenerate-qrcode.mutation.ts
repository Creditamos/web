import {
  type QueryClient,
  type UseMutationResult,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import { api } from "@/lib/axios"
import type { WhatsappStatus } from "../interfaces"

function regenerateQrcode(): Promise<WhatsappStatus> {
  return api.post<WhatsappStatus>("/whatsapp/status/qrcode").then((res) => res.data)
}

export type RegenerateQrcodeMutationResult = UseMutationResult<WhatsappStatus, Error, void>

/** "Gerar novo código": pede um QR novo à API e atualiza o status em cache. */
export function useRegenerateQrcode(): RegenerateQrcodeMutationResult {
  const queryClient: QueryClient = useQueryClient()

  return useMutation({
    mutationFn: regenerateQrcode,
    onSuccess: (status) => {
      queryClient.setQueryData(["whatsapp", "status"], status)
    },
  })
}
