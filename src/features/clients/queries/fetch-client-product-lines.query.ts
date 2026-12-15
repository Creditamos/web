import { type UseQueryResult, useQuery } from "@tanstack/react-query"
import { api } from "@/lib/axios"

/** F23: linha de produto (subclasse de produto) que o parceiro pode indicar. */
export interface ClientProductLine {
  id: string
  code: string
  name: string
}

function fetchClientProductLines(clientId: string): Promise<ClientProductLine[]> {
  return api.get<ClientProductLine[]>(`/clients/${clientId}/product-lines`).then((res) => res.data)
}

export function useClientProductLines(
  clientId: string,
  enabled = true,
): UseQueryResult<ClientProductLine[], Error> {
  return useQuery({
    queryKey: ["clients", clientId, "product-lines"],
    queryFn: () => fetchClientProductLines(clientId),
    enabled: enabled && Boolean(clientId),
  })
}
