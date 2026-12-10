import {
  type QueryClient,
  type UseMutationResult,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import { api } from "@/lib/axios"
import type { InviteResult, InviteUserInput } from "../types"

function inviteUser(input: InviteUserInput): Promise<InviteResult> {
  return api.post<InviteResult>("/users/invite", input).then((res) => res.data)
}

function resendInvite(userId: string): Promise<InviteResult> {
  return api.post<InviteResult>(`/users/${userId}/invite`).then((res) => res.data)
}

/** P29: convida por e-mail; a pessoa define a própria senha pelo link. */
export function useInviteUser(): UseMutationResult<InviteResult, Error, InviteUserInput> {
  const queryClient: QueryClient = useQueryClient()
  return useMutation({
    mutationFn: inviteUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] })
    },
  })
}

/** Gera um link novo (o anterior deixa de valer) e reenvia o e-mail. */
export function useResendInvite(): UseMutationResult<InviteResult, Error, string> {
  const queryClient: QueryClient = useQueryClient()
  return useMutation({
    mutationFn: resendInvite,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] })
    },
  })
}
