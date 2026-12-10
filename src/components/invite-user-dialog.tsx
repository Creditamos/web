"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/button"
import { Dialog } from "@/components/Dialog"
import { FormField } from "@/components/form-field"
import { Input } from "@/components/input"
import { InviteLink } from "@/components/invite-link"
import { RolePicker } from "@/components/role-picker"
import { useRoles } from "@/features/roles"
import { type InviteResult, useInviteUser } from "@/features/users"

interface InviteUserDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** P29 / Figma T15 "+ Convidar usuário": e-mail e perfis; a pessoa define nome e senha. */
export function InviteUserDialog({ open, onOpenChange }: InviteUserDialogProps) {
  const { data: roles } = useRoles()
  const inviteUser = useInviteUser()
  const [email, setEmail] = useState("")
  const [name, setName] = useState("")
  const [roleIds, setRoleIds] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<InviteResult | null>(null)

  useEffect(() => {
    if (!open) return
    setEmail("")
    setName("")
    setRoleIds([])
    setError(null)
    setResult(null)
  }, [open])

  const toggleRole = (roleId: string) =>
    setRoleIds((prev) =>
      prev.includes(roleId) ? prev.filter((id) => id !== roleId) : [...prev, roleId],
    )

  const handleSubmit = async (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    if (roleIds.length === 0) {
      setError("Marque pelo menos um perfil de acesso.")
      return
    }
    try {
      setResult(
        await inviteUser.mutateAsync({
          email: email.trim(),
          ...(name.trim() ? { name: name.trim() } : {}),
          role_ids: roleIds,
        }),
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível enviar o convite.")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Content className="max-w-lg">
        {result ? (
          <>
            <Dialog.Header>
              <Dialog.Title>Convite criado</Dialog.Title>
              <Dialog.Description>
                A pessoa define o nome e a senha pelo link. Até lá, ela aparece na lista como
                “Convite pendente”.
              </Dialog.Description>
            </Dialog.Header>
            <Dialog.Body>
              <InviteLink result={result} />
            </Dialog.Body>
            <Dialog.Footer>
              <Button type="button" onClick={() => onOpenChange(false)}>
                Concluir
              </Button>
            </Dialog.Footer>
          </>
        ) : (
          <form onSubmit={handleSubmit}>
            <Dialog.Header>
              <Dialog.Title>Convidar usuário</Dialog.Title>
              <Dialog.Description>
                Enviamos um link por e-mail para a pessoa criar a própria senha.
              </Dialog.Description>
            </Dialog.Header>
            <Dialog.Body className="flex flex-col gap-5">
              <FormField htmlFor="invite-email" label="E-mail">
                <Input
                  id="invite-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  maxLength={255}
                  placeholder="pessoa@creditamos.com.br"
                  autoFocus
                />
              </FormField>
              <FormField
                htmlFor="invite-name"
                label="Nome"
                optional
                hint="A pessoa pode corrigir o nome ao aceitar o convite."
              >
                <Input
                  id="invite-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={255}
                  placeholder="Nome completo"
                />
              </FormField>
              <div className="space-y-2">
                <div>
                  <p className="text-sm font-medium text-text-primary">Perfis de acesso</p>
                  <p className="text-xs text-muted-foreground">
                    O usuário recebe as permissões de todos os perfis marcados.
                  </p>
                </div>
                <RolePicker
                  roles={roles?.filter((role) => role.isActive)}
                  selected={roleIds}
                  onToggle={toggleRole}
                />
              </div>
              {error ? (
                <p role="alert" className="text-sm text-status-rejected-fg">
                  {error}
                </p>
              ) : null}
            </Dialog.Body>
            <Dialog.Footer>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={inviteUser.isPending}>
                {inviteUser.isPending ? "Enviando..." : "Enviar convite"}
              </Button>
            </Dialog.Footer>
          </form>
        )}
      </Dialog.Content>
    </Dialog>
  )
}
