import { supabase } from "@/lib/supabase";

/**
 * Parte LIVIANA del Wrapped (la que se carga siempre en el layout del alumno):
 * sin zod ni nada pesado. El resto vive en el chunk diferido.
 */
export type WrappedStatus = {
  eligible: boolean;
  /** Se puede abrir (desde el 8/12, sin fin): tarjeta del perfil. */
  available: boolean;
  /** Ventana de lanzamiento (7 al 20/12): apertura automática y tarjeta del Inicio. */
  featured: boolean;
  seen: boolean;
  sessions: number;
};

export function parseStatus(raw: unknown): WrappedStatus {
  const o = raw !== null && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  return {
    eligible: o.eligible === true,
    available: o.available === true,
    // Servidor sin la migración del 7/12: "available" era la ventana.
    featured: typeof o.featured === "boolean" ? o.featured : o.available === true,
    seen: o.seen === true,
    sessions: typeof o.sessions === "number" && Number.isFinite(o.sessions) ? o.sessions : 0,
  };
}

/**
 * El Wrapped completo, SIN validar (zod vive en el chunk diferido). Lo pide el
 * gate apenas decide abrirlo, en paralelo con la descarga del código, para no
 * encadenar "bajar chunk → recién ahí pedir los datos". Lo valida la experiencia.
 */
export async function fetchWrappedRaw(): Promise<unknown> {
  const { data, error } = await supabase.rpc("get_wrapped_2026");
  if (error) throw error;
  return data;
}

/** Consulta liviana: ¿tiene Wrapped, está disponible, ya lo vio? */
export async function fetchWrappedStatus(): Promise<WrappedStatus> {
  const { data, error } = await supabase.rpc("get_wrapped_2026_status");
  if (error) throw error;
  return parseStatus(data);
}
