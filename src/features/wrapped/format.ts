/**
 * Formatos es-AR del Wrapped (US-4). ÚNICO lugar donde un número pasa a texto.
 * Todas las funciones devuelven `null` ante un valor inválido (NaN, Infinity,
 * negativo, no-número): quien llama no dibuja el elemento. Nunca "NaN".
 *
 * El agrupado de miles se hace a mano (no con Intl) para que sea idéntico en
 * todos los navegadores: algunos motores no agrupan los números de 4 cifras.
 */

export function isNum(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function group(intPart: string): string {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** Entero con punto de miles: 186400 → "186.400". */
export function fmtInt(v: unknown): string | null {
  if (!isNum(v) || v < 0) return null;
  return group(String(Math.round(v)));
}

/**
 * Hasta 1 decimal con coma y sin ceros de más: 62.5 → "62,5"; 60 → "60";
 * 2.74 → "2,7"; 1234.5 → "1.234,5".
 */
export function fmtDec(v: unknown): string | null {
  if (!isNum(v) || v < 0) return null;
  const rounded = Math.round(v * 10) / 10;
  const [i, d] = rounded.toFixed(1).split(".");
  return d === "0" ? group(i) : `${group(i)},${d}`;
}

/** Diferencia de kilos con signo: 22.5 → "+22,5". 0 o negativo → null. */
export function fmtGain(v: unknown): string | null {
  if (!isNum(v) || v <= 0) return null;
  const s = fmtDec(v);
  return s === null || s === "0" ? null : `+${s}`;
}

/** "07:40" → "7:40 AM"; "19:05" → "7:05 PM"; "00:10" → "12:10 AM". */
export function fmtTime(hhmm: unknown): string | null {
  if (typeof hhmm !== "string") return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}

export const MONTHS = [
  "ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO",
  "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE",
] as const;

const MONTHS_SHORT = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];
const DAYS_SHORT = ["LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM"];

/** Día ISO (1 = lunes … 7 = domingo). */
export const WEEKDAYS_PLURAL = [
  "LOS LUNES", "LOS MARTES", "LOS MIÉRCOLES", "LOS JUEVES", "LOS VIERNES", "LOS SÁBADOS", "LOS DOMINGOS",
] as const;
export const WEEKDAYS_INITIALS = ["LU", "MA", "MI", "JU", "VI", "SA", "DO"] as const;

export function fmtMonth(m: unknown): string | null {
  return isNum(m) && Number.isInteger(m) && m >= 1 && m <= 12 ? MONTHS[m - 1] : null;
}

function parseIsoDate(s: unknown): Date | null {
  if (typeof s !== "string") return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return Number.isNaN(d.getTime()) ? null : d;
}

/** "2026-05-14" → "JUE 14 MAY". */
export function fmtShortDate(s: unknown): string | null {
  const d = parseIsoDate(s);
  if (!d) return null;
  const dow = (d.getUTCDay() + 6) % 7; // lunes = 0
  return `${DAYS_SHORT[dow]} ${d.getUTCDate()} ${MONTHS_SHORT[d.getUTCMonth()]}`;
}

/** Mes (en minúscula) de una fecha ISO: "2026-08-03" → "agosto". */
export function monthNameOf(s: unknown): string | null {
  const d = parseIsoDate(s);
  return d ? MONTHS[d.getUTCMonth()].toLowerCase() : null;
}

/** Nombre del alumno para títulos: recorta, colapsa espacios, mayúsculas. */
export function fmtName(s: unknown): string {
  if (typeof s !== "string") return "";
  // Solo el primer nombre ("Fernando Federico" → "FERNANDO"): menos texto en pantalla.
  return (s.trim().split(/\s+/)[0] ?? "").toUpperCase();
}

/** Texto de la base para mostrar en mayúsculas (ejercicios). Nunca HTML. */
export function fmtLabel(s: unknown, max = 80): string {
  if (typeof s !== "string") return "";
  const clean = s.replace(/\s+/g, " ").trim();
  return (clean.length > max ? `${clean.slice(0, max - 1)}…` : clean).toUpperCase();
}

/** Plural simple: (1, "VEZ", "VECES"). */
export function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}
