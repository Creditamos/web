"use client"

import { useForm } from "@tanstack/react-form"
import {
  CircleAlertIcon,
  EyeIcon,
  EyeOffIcon,
  FileCheck2Icon,
  Loader2Icon,
  LockIcon,
  MailIcon,
  MessageCircleIcon,
  UsersIcon,
} from "lucide-react"
import Image from "next/image"
import { useSearchParams } from "next/navigation"
import { type KeyboardEvent, type ReactNode, Suspense, useState } from "react"
import { Button } from "@/components/button"
import { Input } from "@/components/input"
import { Label } from "@/components/label"
import { ApiError, api } from "@/lib/axios"
import { loginSchema } from "@/schemas/auth.schema"

function safeNext(raw: string | null): string {
  // "//host" seria tratado pelo navegador como outro domínio.
  if (raw?.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/api")) {
    return raw
  }
  return "/"
}

function loginErrorMessage(err: unknown): string {
  if (!(err instanceof ApiError)) return "Erro inesperado. Tente novamente."
  if (err.status === 401) return "E-mail ou senha inválidos. Confira os dados e tente de novo."
  if (err.status === 429) return "Muitas tentativas seguidas. Aguarde um minuto e tente de novo."
  return err.message
}

const HIGHLIGHTS: Array<{ icon: ReactNode; title: string; text: string }> = [
  {
    icon: <FileCheck2Icon className="size-4" />,
    title: "Propostas do início ao fim",
    text: "Cada etapa da análise, com os documentos e os aceites assinados.",
  },
  {
    icon: <UsersIcon className="size-4" />,
    title: "Parceiros e indicações",
    text: "A rede de cada parceiro, os convites e as indicações em um só lugar.",
  },
  {
    icon: <MessageCircleIcon className="size-4" />,
    title: "Atendimento pelo WhatsApp",
    text: "As conversas do bot guardadas em cada indicação.",
  },
]

function Brand({ className }: { className?: string }) {
  return (
    <div className={className}>
      <div className="flex items-center gap-1.5">
        <Image
          src="/images/logo.webp"
          alt=""
          width={980}
          height={1081}
          className="h-[22px] w-auto"
          priority
        />
        <span className="text-xl font-semibold tracking-tight text-white">Creditamos</span>
      </div>
    </div>
  )
}

/** Lado da marca: o mesmo azul-marinho e o verde da barra lateral do painel. */
function BrandPanel() {
  return (
    <aside className="relative hidden w-[44%] max-w-[620px] flex-col justify-between overflow-hidden bg-sidebar px-14 py-12 text-white lg:flex">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 -right-40 size-[460px] rounded-full bg-brand-primary/20 blur-[120px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-48 -left-32 size-[420px] rounded-full bg-brand-primary/10 blur-[120px]"
      />

      <Brand className="relative" />

      <div className="relative max-w-[420px]">
        <p className="text-xs font-semibold tracking-[0.12em] text-brand-primary uppercase">
          Painel administrativo
        </p>
        <h2 className="mt-3 text-[32px] leading-[40px] font-bold tracking-[-0.3px]">
          Gestão de propostas de crédito
        </h2>
        <ul className="mt-10 space-y-6">
          {HIGHLIGHTS.map((item) => (
            <li key={item.title} className="flex gap-3.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-white/8 text-brand-primary ring-1 ring-white/10">
                {item.icon}
              </span>
              <div>
                <p className="text-sm font-semibold">{item.title}</p>
                <p className="mt-0.5 text-sm leading-5 text-white/65">{item.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <p className="relative text-xs text-white/45">
        © {new Date().getFullYear()} Creditamos. Acesso restrito à equipe.
      </p>
    </aside>
  )
}

function FieldError({ errors }: { errors: Array<{ message: string } | undefined> }) {
  const message = errors.find(Boolean)?.message
  if (!message) return null
  return (
    <p className="flex items-center gap-1.5 text-xs font-medium text-destructive">
      <CircleAlertIcon className="size-3.5 shrink-0" />
      {message}
    </p>
  )
}

function LoginForm() {
  const [error, setError] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [capsLock, setCapsLock] = useState(false)
  const searchParams = useSearchParams()
  const next = safeNext(searchParams.get("next"))

  const form = useForm({
    defaultValues: {
      email: "",
      password: "",
    },
    // Valida ao sair do campo e ao enviar, sem marcar erro enquanto a pessoa digita.
    validators: {
      onBlur: loginSchema,
      onSubmit: loginSchema,
    },
    onSubmit: async ({ value }) => {
      setError("")
      try {
        await api.post("/auth/login", { email: value.email.trim(), password: value.password })
        window.location.href = next
      } catch (err) {
        setError(loginErrorMessage(err))
      }
    },
  })

  const trackCapsLock = (event: KeyboardEvent<HTMLInputElement>) => {
    setCapsLock(event.getModifierState("CapsLock"))
  }

  return (
    <div className="flex min-h-screen bg-background">
      <BrandPanel />

      <main className="flex flex-1 flex-col">
        {/* No celular e no tablet a marca fica numa faixa no topo, como a barra do painel. */}
        <header className="flex h-16 items-center bg-sidebar px-5 lg:hidden">
          <Brand />
        </header>

        <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
          <div className="w-full max-w-[420px] animate-in duration-700 ease-out fill-mode-both fade-in slide-in-from-bottom-4">
            <section className="rounded-[14px] bg-white px-6 py-8 shadow-[0_6px_24px_rgba(3,8,42,0.06)] sm:px-[34px] sm:py-10">
              <h1 className="text-2xl leading-[30px] font-bold tracking-[-0.11px] text-text-primary sm:text-[28px] sm:leading-[35px]">
                Entrar no painel
              </h1>
              <p className="mt-1 text-sm leading-[18px] text-text-secondary">
                Use o e-mail e a senha do seu acesso.
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  form.handleSubmit()
                }}
                className="mt-8 space-y-5"
                noValidate
              >
                <form.Field
                  name="email"
                  children={(field) => (
                    <div className="space-y-1.5">
                      <Label htmlFor="email">E-mail</Label>
                      <div className="relative">
                        <MailIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-placeholder" />
                        <Input
                          id="email"
                          name="email"
                          type="email"
                          inputMode="email"
                          autoComplete="username"
                          autoCapitalize="none"
                          spellCheck={false}
                          autoFocus
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(e) => field.handleChange(e.target.value)}
                          placeholder="seu.nome@creditamos.com.br"
                          aria-invalid={field.state.meta.errors.length > 0}
                          className="h-[42px] pl-9"
                        />
                      </div>
                      <FieldError errors={field.state.meta.errors} />
                    </div>
                  )}
                />

                <form.Field
                  name="password"
                  children={(field) => (
                    <div className="space-y-1.5">
                      <Label htmlFor="password">Senha</Label>
                      <div className="relative">
                        <LockIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-placeholder" />
                        <Input
                          id="password"
                          name="password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="current-password"
                          value={field.state.value}
                          onBlur={() => {
                            field.handleBlur()
                            setCapsLock(false)
                          }}
                          onChange={(e) => field.handleChange(e.target.value)}
                          onKeyDown={trackCapsLock}
                          onKeyUp={trackCapsLock}
                          placeholder="Sua senha"
                          aria-invalid={field.state.meta.errors.length > 0}
                          className="h-[42px] pr-10 pl-9"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? "Esconder senha" : "Mostrar senha"}
                          aria-pressed={showPassword}
                          className="absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-text-placeholder transition-colors hover:bg-muted hover:text-text-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                        >
                          {showPassword ? (
                            <EyeOffIcon className="size-4" />
                          ) : (
                            <EyeIcon className="size-4" />
                          )}
                        </button>
                      </div>
                      <FieldError errors={field.state.meta.errors} />
                      {capsLock ? (
                        <p className="text-xs font-medium text-status-awaiting-fg">
                          Caps Lock ativado.
                        </p>
                      ) : null}
                    </div>
                  )}
                />

                {error ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-[10px] bg-status-rejected-bg px-3.5 py-3 text-sm text-status-rejected-fg"
                  >
                    <CircleAlertIcon className="mt-0.5 size-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                ) : null}

                <form.Subscribe
                  selector={(state) => state.isSubmitting}
                  children={(isSubmitting) => (
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="h-[42px] w-full text-[15px]"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2Icon className="animate-spin" />
                          Entrando...
                        </>
                      ) : (
                        "Entrar"
                      )}
                    </Button>
                  )}
                />
              </form>

              <p className="mt-6 border-t border-border-subtle pt-5 text-center text-xs leading-5 text-text-secondary">
                Esqueceu a senha ou ainda não tem acesso? Peça a um administrador do painel.
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  )
}
