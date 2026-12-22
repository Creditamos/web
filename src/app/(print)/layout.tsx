import { Suspense } from "react"
import { AuthGate } from "@/components/auth-gate"
import { Loading } from "@/components/loading"
import { RouteGuard } from "@/components/route-guard"
import { AuthProvider } from "@/providers/auth.provider"
import { QueryProvider } from "@/providers/query.provider"

/** Páginas para imprimir ou salvar em PDF: sem barra lateral nem topo. */
export default function PrintLayout({ children }: LayoutProps<"/">) {
  return (
    <AuthProvider>
      <QueryProvider>
        <AuthGate>
          <div className="mx-auto w-full max-w-3xl px-6 py-8 print:max-w-none print:p-0">
            <Suspense fallback={<Loading />}>
              <RouteGuard>{children}</RouteGuard>
            </Suspense>
          </div>
        </AuthGate>
      </QueryProvider>
    </AuthProvider>
  )
}
