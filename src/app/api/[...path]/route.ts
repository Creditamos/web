import { type NextRequest, NextResponse } from "next/server"

const API_URL: string = process.env.API_URL || "http://localhost:3001/api"
const API_KEY: string | undefined = process.env.API_KEY

const SAFE_FORWARD: readonly string[] = [
  "content-type",
  "accept",
  "cookie",
  "origin",
  "x-forwarded-for",
] as const

interface ProxyContextParams {
  path: string[]
}

interface ProxyContext {
  params: Promise<ProxyContextParams>
}

async function proxyHandler(req: NextRequest, ctx: ProxyContext): Promise<NextResponse> {
  const { path } = await ctx.params
  const pathname: string = (path ?? []).join("/")
  const target: string = `${API_URL}/${pathname}${req.nextUrl.search}`

  const headers: Record<string, string> = {}

  if (API_KEY) headers["x-api-key"] = API_KEY

  for (const header of SAFE_FORWARD) {
    const value: string | null = req.headers.get(header)
    if (value) headers[header] = value
  }

  // P46: repassa a cadeia inteira do X-Forwarded-For (o proxy de entrada põe o
  // IP real no fim). A API confia só nos proxies internos e acha o visitante
  // pela direita — usar o primeiro valor deixaria o visitante forjar o IP.
  if (!headers["x-forwarded-for"]) {
    const realIp: string | null = req.headers.get("x-real-ip")
    if (realIp) headers["x-forwarded-for"] = realIp
  }

  const init: RequestInit = {
    method: req.method,
    headers,
    ...(req.method !== "GET" && req.method !== "HEAD" ? { body: await req.arrayBuffer() } : {}),
  }

  const upstream: Response = await fetch(target, init)

  const responseHeaders: Headers = new Headers()

  const ct = upstream.headers.get("content-type")

  if (ct) responseHeaders.set("content-type", ct)

  // Documentos dos contatos abrem com o nome original do arquivo.
  const disposition = upstream.headers.get("content-disposition")

  if (disposition) responseHeaders.set("content-disposition", disposition)

  const setCookies: string[] = upstream.headers.getSetCookie?.() ?? []

  for (const sc of setCookies) {
    responseHeaders.append("set-cookie", sc)
  }

  return new NextResponse(await upstream.arrayBuffer(), {
    status: upstream.status,
    headers: responseHeaders,
  })
}

export {
  proxyHandler as GET,
  proxyHandler as POST,
  proxyHandler as PUT,
  proxyHandler as PATCH,
  proxyHandler as DELETE,
}
