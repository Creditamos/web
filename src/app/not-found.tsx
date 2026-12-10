import Link from "next/link"

/** P55: 404 fora do painel (sem login), em português. */
export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-6 text-center">
      <p className="text-sm font-semibold text-text-muted">404</p>
      <h1 className="text-2xl font-bold text-text-primary">Página não encontrada</h1>
      <p className="max-w-md text-sm text-text-secondary">
        O endereço pode estar errado ou a página pode ter sido removida.
      </p>
      <Link href="/" className="mt-2 text-sm font-semibold text-brand-secondary underline">
        Ir para o Painel
      </Link>
    </main>
  )
}
