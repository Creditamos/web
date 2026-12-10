import { notFound } from "next/navigation"

/** P55: endereço inexistente dentro do painel cai no 404 com o menu (not-found.tsx ao lado). */
export default function MissingPage(): never {
  notFound()
}
