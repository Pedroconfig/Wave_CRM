/** Format a numeric amount as currency in pt-BR (e.g. R$ 1.500,00). */
export function formatCurrency(value: number, currency = "BRL"): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency,
  }).format(value);
}

/** Format a numeric amount for editable currency inputs (e.g. 1.500,00). */
export function formatCurrencyInput(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

// Sem timezone por usuário no schema, fixamos America/Sao_Paulo (o mercado
// deste produto) — sem isso, o horário renderiza no fuso do processo do
// servidor, que normalmente é UTC, e pode ficar horas errado pro usuário.
const DISPLAY_TIME_ZONE = "America/Sao_Paulo";

/** Format a date/time in pt-BR (e.g. 02/07/2026 14:30). */
export function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: DISPLAY_TIME_ZONE,
  }).format(date);
}

/** Format just the time in pt-BR (e.g. 14:30) — for chat bubbles. */
export function formatTime(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeStyle: "short",
    timeZone: DISPLAY_TIME_ZONE,
  }).format(date);
}

/**
 * Format a date-only value in pt-BR (e.g. 02/07/2026), rendered in UTC so a
 * date entered as YYYY-MM-DD shows the same calendar day regardless of tz.
 */
export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeZone: "UTC",
  }).format(date);
}
