import {
  type QueryClient,
  type UseMutationResult,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import { api } from "@/lib/axios"
import type { ClientProductLine } from "../queries/fetch-client-product-lines.query"

interface UpdateClientProductLinesParams {
  clientId: string
  productSubclassIds: string[]
}

function updateClientProductLines({
  clientId,
  productSubclassIds,
}: UpdateClientProductLinesParams): Promise<ClientProductLine[]> {
  return api
    .put<ClientProductLine[]>(`/clients/${clientId}/product-lines`, {
      product_subclass_ids: productSubclassIds,
    })
    .then((res) => res.data)
}

/** F23: troca as linhas de produto que o parceiro pode indicar. */
export function useUpdateClientProductLines(): UseMutationResult<
  ClientProductLine[],
  Error,
  UpdateClientProductLinesParams
> {
  const queryClient: QueryClient = useQueryClient()

  return useMutation({
    mutationFn: updateClientProductLines,
    onSuccess: (lines, { clientId }) => {
      queryClient.setQueryData(["clients", clientId, "product-lines"], lines)
    },
  })
}
