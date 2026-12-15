import { type UseQueryResult, useQuery } from "@tanstack/react-query"
import { api } from "@/lib/axios"
import type { BankAttempt } from "../interfaces/credit-proposal.interface"

function fetchBankAttempts(id: string): Promise<BankAttempt[]> {
  return api.get<BankAttempt[]>(`/proposals/${id}/bank-attempts`).then((res) => res.data)
}

/** F17: bancos por onde a proposta passou. */
export function useBankAttempts(id: string): UseQueryResult<BankAttempt[], Error> {
  return useQuery({
    queryKey: ["proposals", id, "bank-attempts"],
    queryFn: () => fetchBankAttempts(id),
    enabled: !!id,
  })
}
