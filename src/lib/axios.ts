import axios, { type AxiosError, type AxiosInstance } from "axios"

export class ApiError extends Error {
  public readonly status: number
  public readonly body: unknown

  public constructor(status: number, message: string, body?: unknown) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.body = body
  }
}

export const api: AxiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || "/api",
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
})

function toApiError(error: AxiosError<{ message?: string | string[] }>): ApiError {
  const status = error.response?.status ?? 0
  const raw = error.response?.data?.message
  const message =
    (Array.isArray(raw) ? raw.join(" ") : raw) ||
    (status === 0
      ? "Não foi possível falar com o servidor. Verifique a conexão."
      : error.message) ||
    "Erro na API"
  return new ApiError(status, message, error.response?.data)
}

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string | string[] }>) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      const pathname = window.location.pathname
      const onLoginPage = pathname.endsWith("/login")
      if (!onLoginPage) {
        const next = !pathname.startsWith("/api") ? `?next=${encodeURIComponent(pathname)}` : ""
        window.location.href = `/login${next}`
      }
    }

    // P47: sempre ApiError (inclusive no 401), para as telas tratarem o status.
    return Promise.reject(toApiError(error))
  },
)
