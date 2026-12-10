export interface User {
  id: string
  name: string
  email: string
  roleIds: string[]
  roleNames: string[]
  isActive: boolean
  /** P29: `invited` enquanto a pessoa não aceitar o convite. */
  status: "active" | "inactive" | "invited"
  inviteExpiresAt: string | null
  lastLoginAt: string | null
  createdAt: string
  updatedAt: string
}
