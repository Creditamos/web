import { existsSync } from "node:fs"
import path from "node:path"
import type { NextConfig } from "next"

// Dentro do Docker o app é buildado isolado (sem o superproject em ../../);
// a raiz de tracing/turbopack só é aplicada quando o monorepo existe.
const monorepoRoot = path.join(__dirname, "../../")
const inMonorepo = existsSync(path.join(monorepoRoot, "package.json"))

// Arquivos enviados (fotos de usuário, documentos) ficam em `<API>/uploads` quando o
// storage é local e STORAGE_PUBLIC_BASE_URL está vazio: o painel repassa `/uploads/*`.
const apiOrigin = new URL(process.env.API_URL || "http://localhost:3001/api").origin

const nextConfig: NextConfig = {
  reactCompiler: true,
  async rewrites() {
    return [{ source: "/uploads/:path*", destination: `${apiOrigin}/uploads/:path*` }]
  },
  // O painel vive no domínio próprio (painel.creditamos.com.br), na raiz do
  // host — sem basePath. A landing (creditamos.com.br) é outro domínio e não
  // colide com rotas ou assets.
  ...(inMonorepo
    ? {
        outputFileTracingRoot: monorepoRoot,
        turbopack: { root: monorepoRoot },
      }
    : {}),
}

export default nextConfig
