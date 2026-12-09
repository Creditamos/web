import { type UseQueryResult, useQuery } from "@tanstack/react-query"
import { api } from "@/lib/axios"

function fetchLeadNewCount(): Promise<number> {
  return api.get<{ count: number }>("/leads/new-count").then((res) => res.data.count)
}

/** Contatos do site ainda não atendidos, para o aviso no menu. */
export function useLeadNewCount(enabled = true): UseQueryResult<number, Error> {
  return useQuery({
    enabled,
    queryKey: ["leads", "new-count"],
    queryFn: fetchLeadNewCount,
    refetchInterval: 60_000,
  })
}
