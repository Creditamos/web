import {
  type QueryClient,
  type UseMutationResult,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import { api } from "@/lib/axios"
import type { Lead, LeadStatus } from "../interfaces"

interface UpdateLeadVariables {
  id: string
  input: { status?: LeadStatus; notes?: string }
}

function updateLead({ id, input }: UpdateLeadVariables): Promise<Lead> {
  return api.patch<Lead>(`/leads/${id}`, input).then((res) => res.data)
}

export type UpdateLeadMutationResult = UseMutationResult<Lead, Error, UpdateLeadVariables>

export function useUpdateLead(): UpdateLeadMutationResult {
  const queryClient: QueryClient = useQueryClient()

  return useMutation({
    mutationFn: updateLead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leads"] })
    },
  })
}
