"use client"

import { CheckCircle2Icon, CircleAlertIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { use, useEffect, useState } from "react"
import { Button } from "@/components/button"
import { FormField } from "@/components/form-field"
import { Input } from "@/components/input"
import { Loading } from "@/components/loading"
import { ApiError, api } from "@/lib/axios"

interface InvitePreview {
  email: string
  name: string
  expiresAt: string
}

type State =
  | { kind: "loading" }
  | { kind: "invalid"; message: string }
  | { kind: "form"; invite: InvitePreview }
  | { kind: "done"; email: string }

/** P29: tela pública do convite — a pessoa define nome e senha. */
export default function AcceptInvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)
  const [state, setState] = useState<State>({ kind: "loading" })

  useEffect(() => {
    let cancelled = false
    api
      .get<InvitePreview>(`/invites/${encodeURIComponent(token)}`)
      .then((res) => {
        if (!cancelled) setState({ kind: "form", invite: res.data })
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setState({
          kind: "invalid",
          message:
            err instanceof ApiError && (err.status === 404 || err.status === 410)
              ? err.message
              : "Não foi possível abrir o convite agora. Tente de novo em instantes.",
        })
      })
    return () => {
      cancelled = true
    }
  }, [token])

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3">
          <Image
            src="/images/logo.webp"
            alt="Creditamos"
            width={980}
            height={1081}
            className="h-12 w-auto"
            priority
          />
          <div className="text-center">
            <h1 className="text-lg font-semibold tracking-tight">Criar acesso ao painel</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Você foi convidado para o painel administrativo da Creditamos.
            </p>
          </div>
        </div>

        {state.kind === "loading" ? <Loading /> : null}

        {state.kind === "invalid" ? (
          <div className="space-y-4 text-center">
            <p
              role="alert"
              className="flex items-start gap-2 rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2.5 text-left text-sm text-destructive"
            >
              <CircleAlertIcon className="mt-0.5 size-4 shrink-0" />
              {state.message}
            </p>
            <Link href="/login" className="text-sm font-semibold text-brand-secondary underline">
              Ir para o login
            </Link>
          </div>
        ) : null}

        {state.kind === "form" ? (
          <AcceptForm
            token={token}
            invite={state.invite}
            onDone={(email) => setState({ kind: "done", email })}
          />
        ) : null}

        {state.kind === "done" ? (
          <div className="space-y-4 text-center">
            <p className="flex items-start gap-2 rounded-md bg-status-approved-bg px-3 py-2.5 text-left text-sm text-text-primary">
              <CheckCircle2Icon className="mt-0.5 size-4 shrink-0 text-status-approved-fg" />
              Acesso criado. Entre com {state.email} e a senha que você definiu.
            </p>
            <Button className="w-full" onClick={() => window.location.assign("/login")}>
              Entrar no painel
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  )
}

function AcceptForm({
  token,
  invite,
  onDone,
}: {
  token: string
  invite: InvitePreview
  onDone: (email: string) => void
}) {
  const [name, setName] = useState(invite.name)
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    if (password.length < 8) {
      setError("A senha precisa ter pelo menos 8 caracteres.")
      return
    }
    if (password !== confirm) {
      setError("As senhas não são iguais.")
      return
    }
    setSubmitting(true)
    try {
      const res = await api.post<{ email: string }>("/invites/accept", {
        token,
        name: name.trim(),
        password,
      })
      onDone(res.data.email)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível criar o acesso.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FormField htmlFor="invite-email" label="E-mail">
        <Input id="invite-email" value={invite.email} readOnly disabled autoComplete="username" />
      </FormField>
      <FormField htmlFor="invite-name" label="Seu nome">
        <Input
          id="invite-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={255}
          autoComplete="name"
        />
      </FormField>
      <FormField htmlFor="invite-password" label="Senha" hint="Mínimo de 8 caracteres.">
        <Input
          id="invite-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="••••••••"
        />
      </FormField>
      <FormField htmlFor="invite-password-confirm" label="Confirme a senha">
        <Input
          id="invite-password-confirm"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="••••••••"
        />
      </FormField>
      {error ? (
        <p
          role="alert"
          className="rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2.5 text-sm text-destructive"
        >
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={submitting} className="w-full">
        {submitting ? "Criando acesso..." : "Criar acesso"}
      </Button>
    </form>
  )
}
