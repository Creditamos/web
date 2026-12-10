export interface CreateUserInput {
  name: string
  email: string
  password: string
  role_ids?: string[]
}

export type UpdateUserInput = Partial<CreateUserInput> & {
  is_active?: boolean
}

/** P29: convite — só o e-mail é obrigatório; a pessoa define nome e senha. */
export interface InviteUserInput {
  email: string
  name?: string
  role_ids?: string[]
}

export interface InviteResult {
  user: import("./interfaces").User
  /** Link do convite: absoluto se a API conhece a URL do painel, senão só o caminho. */
  inviteUrl: string
  emailSent: boolean
}
