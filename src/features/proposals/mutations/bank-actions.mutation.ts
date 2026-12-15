import {
  type QueryClient,
  type UseMutationResult,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import { api } from "@/lib/axios"
import type { BankRejectionReason } from "../interfaces/credit-proposal.interface"

/** O que aconteceu depois da ação: enviada a outro banco, sem banco, aprovada ou recusada. */
export type BankOutcome = "sent" | "no-bank" | "approved" | "rejected"

export type BankAction =
  | { kind: "decision"; decision: "approve"; approvedAmount: number }
  | { kind: "decision"; decision: "reject"; reason: BankRejectionReason; note?: string }
  | { kind: "next" }
  | { kind: "choose"; productId: string }

function runBankAction(id: string, action: BankAction): Promise<BankOutcome> {
  const request =
    action.kind === "decision"
      ? api.post<{ outcome: BankOutcome }>(`/proposals/${id}/bank-decision`, {
          decision: action.decision,
          ...(action.decision === "reject"
            ? { reason: action.reason, note: action.note?.trim() || undefined }
            : { approved_amount: action.approvedAmount }),
        })
      : action.kind === "next"
        ? api.post<{ outcome: BankOutcome }>(`/proposals/${id}/next-bank`)
        : api.post<{ outcome: BankOutcome }>(`/proposals/${id}/choose-bank`, {
            product_id: action.productId,
          })
  return request.then((res) => res.data.outcome)
}

/** F17: decisão do banco, "Enviar ao próximo banco" e "Escolher banco". */
export function useBankAction(id: string): UseMutationResult<BankOutcome, Error, BankAction> {
  const queryClient: QueryClient = useQueryClient()
  return useMutation({
    mutationFn: (action: BankAction) => runBankAction(id, action),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["proposals"] })
    },
  })
}
