/**
 * Edición 2026 del Stability Wrapped (specs/stability-wrapped).
 * Las fechas las valida también el servidor (get_wrapped_2026_status): esto es
 * solo un filtro previo para no hacer ninguna request fuera de la ventana.
 */
export const WRAPPED_EDITION = 2026;
export const WRAPPED_AVAILABLE_FROM = "2026-12-08"; // martes, Córdoba (los alumnos lo ven desde acá)
export const WRAPPED_AVAILABLE_TO = "2026-12-20"; // domingo, Córdoba (inclusive)
export const WRAPPED_MIN_SESSIONS = 8;
export const WRAPPED_TZ = "America/Argentina/Cordoba";

/** Duración de cada slide en el avance automático (ms). */
export const SLIDE_MS = 6500;
/** La pantalla de carga dura al menos esto (ms), para que no parpadee. */
export const LOADING_MIN_MS = 1200;
/** Si la carga tarda más que esto (ms), se cierra sin bloquear la app. */
export const LOADING_TIMEOUT_MS = 8000;

/** Fecha de hoy en Córdoba, "YYYY-MM-DD". */
export function todayInCordoba(now: Date = new Date()): string {
  // en-CA formatea como YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: WRAPPED_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Desde el 8/12/2026 (Córdoba) el Wrapped se puede abrir; no vence (queda en el perfil). */
export function isReleased(now: Date = new Date()): boolean {
  return todayInCordoba(now) >= WRAPPED_AVAILABLE_FROM;
}

/** Ventana de lanzamiento: apertura automática y tarjeta del Inicio. */
export function isWithinWindow(now: Date = new Date()): boolean {
  const today = todayInCordoba(now);
  return today >= WRAPPED_AVAILABLE_FROM && today <= WRAPPED_AVAILABLE_TO;
}
