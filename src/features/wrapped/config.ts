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

/**
 * Vista previa: cuentas de alumno de prueba que lo ven desde el 7/12 (un día
 * antes que el resto). Tiene que coincidir con la migración
 * 20261207180000_wrapped_2026_vista_previa.sql (el servidor valida igual).
 */
export const WRAPPED_PREVIEW_STUDENT_IDS: readonly string[] = ["6e9824d6-33e8-4593-bf00-591f3fb4b4f3"];
export const WRAPPED_PREVIEW_FROM = "2026-12-07";

function availableFrom(userId?: string | null): string {
  return userId && WRAPPED_PREVIEW_STUDENT_IDS.includes(userId) ? WRAPPED_PREVIEW_FROM : WRAPPED_AVAILABLE_FROM;
}

/** Desde el 8/12/2026 (Córdoba) el Wrapped se puede abrir; no vence (queda en el perfil). */
export function isReleased(now: Date = new Date(), userId?: string | null): boolean {
  return todayInCordoba(now) >= availableFrom(userId);
}

/** Ventana de lanzamiento: apertura automática y tarjeta del Inicio. */
export function isWithinWindow(now: Date = new Date(), userId?: string | null): boolean {
  const today = todayInCordoba(now);
  return today >= availableFrom(userId) && today <= WRAPPED_AVAILABLE_TO;
}
