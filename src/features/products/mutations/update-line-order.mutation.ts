import {
  type QueryClient,
  type UseMutationResult,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import { api } from "@/lib/axios"
import type { ProductLineOrder } from "../interfaces"

export interface UpdateLineOrderParams {
  subclassId: string
  productIds: string[]
}

function updateLineOrder({ subclassId, productIds }: UpdateLineOrderParams) {
  return api
    .put<ProductLineOrder>(`/products/line-order/${subclassId}`, { product_ids: productIds })
    .then((res) => res.data)
}

/** F17: grava a nova ordem dos bancos de uma linha. */
export function useUpdateLineOrder(): UseMutationResult<
  ProductLineOrder,
  Error,
  UpdateLineOrderParams
> {
  const queryClient: QueryClient = useQueryClient()
  return useMutation({
    mutationFn: updateLineOrder,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] })
    },
  })
}
