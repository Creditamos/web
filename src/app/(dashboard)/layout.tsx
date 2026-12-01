import { Sidebar } from "@/components/Sidebar"
import { TopBar } from "@/components/top-bar"
import { AuthProvider } from "@/providers/auth.provider"
import { QueryProvider } from "@/providers/query.provider"

export default function DashboardLayout({ children }: LayoutProps<"/">) {
  return (
    <AuthProvider>
      <QueryProvider>
        <Sidebar>
          <TopBar />
          <div className="flex w-full flex-1 flex-col pt-6 pr-[52px] pb-10 pl-[51px] animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out fill-mode-both">
            {children}
          </div>
        </Sidebar>
      </QueryProvider>
    </AuthProvider>
  )
}
