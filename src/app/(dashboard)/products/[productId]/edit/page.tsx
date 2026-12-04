import { redirect } from "next/navigation"

/**
 * P12: a edição do produto fica no próprio detalhe, como nos outros cadastros.
 * Esta rota só redireciona, para links antigos continuarem funcionando.
 */
export default async function EditProductPage({
  params,
}: {
  params: Promise<{ productId: string }>
}) {
  const { productId } = await params
  redirect(`/products/${productId}`)
}
