import { type NextRequest, NextResponse } from "next/server"

/** Mesmo nome do cookie HttpOnly que a API grava no login (`SESSION_COOKIE_NAME`). */
const SESSION_COOKIE = "creditamos_session"

/**
 * Sem cookie de sessão, manda para o login antes de renderizar qualquer tela.
 * Sem isso o dashboard (pré-renderizado) aparecia por um instante e só depois
 * o 401 de `/auth/me` levava ao login. A validade da sessão continua sendo
 * checada pela API; aqui só se evita mostrar o painel a quem não tem cookie.
 */
export function proxy(request: NextRequest): NextResponse {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next()

  const { pathname, search } = request.nextUrl
  const login = new URL("/login", request.url)
  login.searchParams.set("next", `${pathname}${search}`)
  return NextResponse.redirect(login)
}

export const config = {
  matcher: [
    // Tudo, menos as telas públicas (login, convite), a API, os arquivos do
    // Next e os arquivos de `public/` e `/uploads`.
    "/((?!login|convite|api|uploads|_next/static|_next/image|images/|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)",
  ],
}
