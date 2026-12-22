import { Suspense } from "react"
import { AuthGate } from "@/components/auth-gate"
import { Loading } from "@/components/loading"
import { RouteGuard } from "@/components/route-guard"
import { Sidebar } from "@/components/Sidebar"
import { TopBar } from "@/components/top-bar"
import { AuthProvider } from "@/providers/auth.provider"
import { QueryProvider } from "@/providers/query.provider"

export default function DashboardLayout({ children }: LayoutProps<"/">) {
  return (
    <AuthProvider>
      <QueryProvider>
        <AuthGate>
          <Sidebar>
            <TopBar />
            <div className="flex w-full flex-1 flex-col px-4 pt-6 pb-10 sm:px-6 lg:px-8 xl:pr-[52px] xl:pl-[51px] animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out fill-mode-both">
              {/* As listas guardam busca e filtros na URL (useSearchParams exige Suspense). */}
              <Suspense fallback={<Loading />}>
                <RouteGuard>{children}</RouteGuard>
              </Suspense>
            </div>
          </Sidebar>
        </AuthGate>
      </QueryProvider>
    </AuthProvider>
  )
}
