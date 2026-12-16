"use client"

import { Trash2Icon } from "lucide-react"
import { useRouter } from "next/navigation"
import { use, useState } from "react"
import { BackLink } from "@/components/back-link"
import { Button } from "@/components/button"
import { Card } from "@/components/Card"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { DetailList } from "@/components/detail-list"
import { ErrorNote } from "@/components/error-note"
import { InviteLink } from "@/components/invite-link"
import { Loading } from "@/components/loading"
import { PageHeader } from "@/components/page-header"
import { ReactivateSection } from "@/components/reactivate-section"
import { StatusBadge } from "@/components/status-badge"
import { UserForm, type UserSubmitValues } from "@/components/user-form"
import {
  type InviteResult,
  isInviteExpired,
  useDeleteUser,
  useResendInvite,
  userStatusBadge,
  useUpdateUser,
  useUserById,
} from "@/features/users"
import { formatDate, formatDateTime } from "@/lib/format"
import { Can } from "@/lib/scopes"
import { useAuth } from "@/providers/auth.provider"

export default function UserDetailPage({ params }: { params: Promise<{ userId: string }> }) {
  const router = useRouter()
  const { admin } = useAuth()
  const { userId } = use(params)
  const { data: user, isLoading, error } = useUserById(userId)
  const updateUser = useUpdateUser()
  const deleteUser = useDeleteUser()
  const resendInvite = useResendInvite()
  const [inviteResult, setInviteResult] = useState<InviteResult | null>(null)
  const [inviteError, setInviteError] = useState<string | null>(null)

  const [formError, setFormError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  if (isLoading) {
    return <Loading />
  }

  if (!user) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Usuário não encontrado"
          description="O usuário pode ter sido desativado ou não existir mais."
          breadcrumb={<BackLink href="/users" label="Usuários" />}
        />
        {error ? <ErrorNote className="m-0">{error.message}</ErrorNote> : null}
      </div>
    )
  }

  const isSelf = admin?.id === user.id
  const badge = userStatusBadge(user)
  const invitePending = user.status === "invited"

  const handleResendInvite = async () => {
    setInviteError(null)
    try {
      setInviteResult(await resendInvite.mutateAsync(user.id))
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : "Não foi possível reenviar o convite.")
    }
  }

  const handleSubmit = async (values: UserSubmitValues) => {
    setFormError(null)
    setSaved(false)
    try {
      await updateUser.mutateAsync({ id: user.id, input: values })
      setSaved(true)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Falha ao salvar o usuário.")
    }
  }

  const handleDeactivate = async () => {
    await deleteUser.mutateAsync(user.id)
    router.push("/users")
  }

  return (
    <div className="space-y-6">
      <PageHeader
        copyId={user.id}
        breadcrumb={<BackLink href="/users" label="Usuários" />}
        title={user.name}
        description={`${user.email}${isSelf ? " · esta é a sua conta" : ""}`}
        actions={<StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <Card.Header>
              <div>
                <Card.Title>Editar usuário</Card.Title>
                <Card.Description>Atualize os dados de acesso do usuário.</Card.Description>
              </div>
              {saved ? <span className="text-sm text-success">Alterações salvas.</span> : null}
            </Card.Header>
            <Card.Content>
              {/* F36: perfil só de leitura vê os dados, sem o formulário. */}
              <Can
                scope="users:update"
                fallback={
                  <p className="text-sm text-muted-foreground">
                    Seu perfil permite consultar este usuário, mas não alterar. Os dados estão em
                    Informações.
                  </p>
                }
              >
                <UserForm
                  initialValues={{
                    name: user.name,
                    email: user.email,
                    role_ids: user.roleIds,
                  }}
                  submitLabel="Salvar alterações"
                  submitting={updateUser.isPending}
                  error={formError}
                  rolesLocked={isSelf}
                  onSubmit={handleSubmit}
                />
              </Can>
            </Card.Content>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <Card.Header>
              <Card.Title>Informações</Card.Title>
            </Card.Header>
            <Card.Content>
              <DetailList
                items={[
                  { label: "Nome", value: user.name },
                  { label: "E-mail", value: user.email },
                  {
                    label: "Perfis",
                    value: user.roleNames.length > 0 ? user.roleNames.join(" · ") : "—",
                  },
                  {
                    label: "Último acesso",
                    value: user.lastLoginAt
                      ? formatDate(user.lastLoginAt)
                      : invitePending
                        ? "—"
                        : "Nunca",
                  },
                  { label: "Criado em", value: formatDate(user.createdAt) },
                ]}
              />
            </Card.Content>
          </Card>

          {invitePending && user.isActive ? (
            <Can scope="users:create">
              <Card>
                <Card.Header>
                  <div>
                    <Card.Title>Convite</Card.Title>
                    <Card.Description>
                      {isInviteExpired(user)
                        ? "O convite expirou. Reenvie para gerar um link novo."
                        : `Aguardando a pessoa criar a senha. O link vale até ${formatDateTime(user.inviteExpiresAt)}.`}
                    </Card.Description>
                  </div>
                </Card.Header>
                <Card.Content className="flex flex-col gap-4">
                  {inviteResult ? <InviteLink result={inviteResult} stacked /> : null}
                  {inviteError ? (
                    <p role="alert" className="text-sm text-status-rejected-fg">
                      {inviteError}
                    </p>
                  ) : null}
                  <Button
                    variant="outline"
                    disabled={resendInvite.isPending}
                    onClick={() => void handleResendInvite()}
                  >
                    {resendInvite.isPending ? "Reenviando..." : "Reenviar convite"}
                  </Button>
                  <p className="text-xs text-text-secondary">
                    Reenviar gera um link novo; o link anterior deixa de funcionar.
                  </p>
                </Card.Content>
              </Card>
            </Can>
          ) : null}

          <Can scope="users:delete">
            <Card>
              <Card.Header>
                <Card.Title className="text-destructive">Zona de perigo</Card.Title>
              </Card.Header>
              <Card.Content>
                {user.isActive ? (
                  <>
                    <p className="mb-4 text-sm text-muted-foreground">
                      {invitePending
                        ? "Desativar o usuário cancela o convite: o link deixa de funcionar."
                        : "Desativar o usuário revoga o acesso ao painel imediatamente."}
                    </p>
                    <Button
                      variant="destructive"
                      disabled={!user.isActive || isSelf || deleteUser.isPending}
                      onClick={() => setConfirmOpen(true)}
                    >
                      <Trash2Icon />
                      Desativar usuário
                    </Button>
                  </>
                ) : (
                  <ReactivateSection
                    description="Reativar o usuário devolve o acesso ao painel com os perfis que ele já tinha."
                    label="Reativar usuário"
                    pending={updateUser.isPending}
                    onReactivate={() =>
                      void updateUser.mutateAsync({ id: user.id, input: { is_active: true } })
                    }
                  />
                )}
              </Card.Content>
            </Card>
          </Can>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Desativar usuário?"
        description={`“${user.name}” perderá o acesso ao painel imediatamente.`}
        confirmLabel="Desativar"
        destructive
        loading={deleteUser.isPending}
        onConfirm={() => void handleDeactivate()}
      />
    </div>
  )
}
