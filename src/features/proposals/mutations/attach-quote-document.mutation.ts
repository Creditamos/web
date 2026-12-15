import {
  type QueryClient,
  type UseMutationResult,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import { api } from "@/lib/axios"

interface AttachQuoteDocumentVariables {
  id: string
  file: File
}

/** F24: anexa a cotação (PDF) do Seguro Saúde à proposta. */
function attachQuoteDocument({
  id,
  file,
}: AttachQuoteDocumentVariables): Promise<{ name: string; at: string }> {
  const formData = new FormData()
  formData.append("file", file)
  return api
    .post<{ name: string; at: string }>(`/proposals/${id}/quote-document`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    })
    .then((res) => res.data)
}

export function useAttachQuoteDocument(): UseMutationResult<
  { name: string; at: string },
  Error,
  AttachQuoteDocumentVariables
> {
  const queryClient: QueryClient = useQueryClient()
  return useMutation({
    mutationFn: attachQuoteDocument,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["proposals"] })
    },
  })
}
