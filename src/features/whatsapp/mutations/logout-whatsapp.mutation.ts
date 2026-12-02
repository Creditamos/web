import {
  type QueryClient,
  type UseMutationResult,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import { api } from "@/lib/axios"
import type { WhatsappStatus } from "../interfaces"

function logoutWhatsapp(): Promise<WhatsappStatus> {
  return api.post<WhatsappStatus>("/whatsapp/status/logout").then((res) => res.data)
}

export type LogoutWhatsappMutationResult = UseMutationResult<WhatsappStatus, Error, void>

/** "Desconectar": encerra a sessão do aparelho e atualiza o status em cache. */
export function useLogoutWhatsapp(): LogoutWhatsappMutationResult {
  const queryClient: QueryClient = useQueryClient()

  return useMutation({
    mutationFn: logoutWhatsapp,
    onSuccess: (status) => {
      queryClient.setQueryData(["whatsapp", "status"], status)
    },
  })
}
