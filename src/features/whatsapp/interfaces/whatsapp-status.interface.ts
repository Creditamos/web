export type WhatsappConnectionStatus = "open" | "connecting" | "close"

export interface WhatsappStatus {
  connectionStatus: WhatsappConnectionStatus
  /** Valor bruto do QR code (code) retornado pela Evolution API, usado pelo qrcode.react. */
  qrcode: string | null
  /** ISO 8601: quando o QR atual deixa de valer (definido pela API). */
  qrcodeExpiresAt: string | null
  /** O último QR venceu: mostrar "Gerar novo código". */
  qrcodeExpired: boolean
}
