import { CompassIcon } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/button"
import { EmptyState } from "@/components/empty-state"

/** P55: 404 dentro do layout do painel, em português. */
export default function DashboardNotFound() {
  return (
    <EmptyState
      className="mt-6"
      icon={<CompassIcon className="size-5" />}
      title="Página não encontrada"
      description="O endereço pode estar errado ou a página pode ter sido removida."
      actions={
        <Link href="/">
          <Button variant="outline">Voltar ao Painel</Button>
        </Link>
      }
    />
  )
}
