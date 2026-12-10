import type { StatusTone } from "@/features/proposals/proposal-status"
import type { User } from "./interfaces"

/** P29: convite expirado continua "invited" na API; a tela diferencia pela data. */
export function isInviteExpired(user: Pick<User, "status" | "inviteExpiresAt">): boolean {
  return (
    user.status === "invited" &&
    user.inviteExpiresAt != null &&
    new Date(user.inviteExpiresAt).getTime() <= Date.now()
  )
}

export function userStatusBadge(user: Pick<User, "status" | "isActive" | "inviteExpiresAt">): {
  label: string
  tone: StatusTone
} {
  if (!user.isActive) return { label: "Inativo", tone: "muted" }
  if (user.status === "invited") {
    return isInviteExpired(user)
      ? { label: "Convite expirado", tone: "danger" }
      : { label: "Convite pendente", tone: "warning" }
  }
  return { label: "Ativo", tone: "success" }
}
