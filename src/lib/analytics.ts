/**
 * Eventos de producto para GA4. El script se carga en src/components/analytics/google-analytics.tsx
 * cuando existe NEXT_PUBLIC_GA_ID. No se envía PII: solo IDs internos, códigos de pedido y montos.
 */
export type AnalyticsEvent =
  | "view_catalog"
  | "search_product"
  | "view_product"
  | "add_to_cart"
  | "view_cart"
  | "begin_checkout"
  | "order_created"
  | "whatsapp_opened"
  | "advance_confirmed"
  | "order_delivered"
  | "login"
  | "sign_up"
  | "incident_reported"
  | "repeat_order"
  | "standing_from_order"
  | "complaint_submitted"

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
  }
}

/** Envía un evento a GA4 si está cargado; no hace nada sin `NEXT_PUBLIC_GA_ID`. Nunca enviar datos personales. */
export function track(event: AnalyticsEvent, params: Record<string, string | number | boolean> = {}) {
  if (typeof window === "undefined") return
  window.gtag?.("event", event, params)
}
