import type { Archetype, TimeBand } from "./schema";

/** Textos que dependen del dato (US-3). Nada de copy fijo en las slides. */

export type BandIcon = "sunrise" | "sun" | "sunset" | "moon";

export const BAND_COPY: Record<
  TimeBand,
  { chip: string; lead: [string, string]; sentence: (pct: string) => [string, string, string]; icon: BandIcon; trait: string }
> = {
  madrugada: {
    chip: "MODO MADRUGADOR",
    lead: ["SOS DE LOS", "QUE LLEGAN"],
    sentence: (pct) => ["El ", `${pct}%`, " de tus sesiones arrancaron antes de las 9. Arrancás el día ganando."],
    icon: "sunrise",
    trait: "MADRUGADA",
  },
  manana: {
    chip: "MODO MEDIODÍA",
    lead: ["SOS DE LOS", "QUE APARECEN"],
    sentence: (pct) => ["El ", `${pct}%`, " de tus sesiones fueron entre las 9 y las 14. Un hueco en el día y ya estás entrenando."],
    icon: "sun",
    trait: "MEDIODÍA",
  },
  tarde: {
    chip: "MODO TARDE",
    lead: ["SOS DE LOS", "QUE CAEN"],
    sentence: (pct) => ["El ", `${pct}%`, " de tus sesiones fueron entre las 14 y las 19. La tarde es tuya."],
    icon: "sunset",
    trait: "TARDE",
  },
  noche: {
    chip: "MODO NOCTURNO",
    lead: ["SOS DE LOS", "QUE CIERRAN"],
    sentence: (pct) => ["El ", `${pct}%`, " de tus sesiones arrancaron después de las 19. El día termina cuando vos decís."],
    icon: "moon",
    trait: "NOCHE",
  },
};

export const ARCHETYPE_COPY: Record<
  Archetype,
  { line1: string; line2: string; sentence: string; punch: string; label: string }
> = {
  maquina_constante: {
    line1: "LA MÁQUINA",
    line2: "CONSTANTE",
    sentence: "No te frena el clima, ni el feriado, ni el sueño.",
    punch: "Vos venís. Siempre.",
    label: "LA MÁQUINA CONSTANTE",
  },
  madrugador_imparable: {
    line1: "EL MADRUGADOR",
    line2: "IMPARABLE",
    sentence: "Mientras la ciudad duerme, vos ya estás entrenando.",
    punch: "El día arranca con vos.",
    label: "MADRUGADOR IMPARABLE",
  },
  nocturno: {
    line1: "EL NOCTURNO",
    line2: "INCANSABLE",
    sentence: "Cuando todos cierran el día, vos lo terminás a pura sesión.",
    punch: "La noche es tuya.",
    label: "NOCTURNO INCANSABLE",
  },
  fuerza_bruta: {
    line1: "LA FUERZA",
    line2: "BRUTA",
    sentence: "Los kilos que antes pesaban hoy son tu entrada en calor.",
    punch: "Cada mes, más.",
    label: "LA FUERZA BRUTA",
  },
  en_ascenso: {
    line1: "EN PLENO",
    line2: "ASCENSO",
    sentence: "Arrancaste con todo y cerraste el año todavía mejor.",
    punch: "Lo mejor está por venir.",
    label: "EN PLENO ASCENSO",
  },
  todo_terreno: {
    line1: "EL TODO",
    line2: "TERRENO",
    sentence: "Mañana, tarde o noche: si hay que entrenar, entrenás.",
    punch: "Sin excusas.",
    label: "EL TODO TERRENO",
  },
};

export const TRAIT_LABEL: Record<"constancia" | "progreso" | "esfuerzo", string> = {
  constancia: "CONSTANCIA",
  progreso: "PROGRESO",
  esfuerzo: "ESFUERZO",
};

/** Frase de la sesión más dura según cuántos días tardó en volver. */
export function comebackLine(days: number | null): [string, string] {
  if (days === null) return ["Y la terminaste", "como un campeón."];
  if (days === 0) return ["Y ese mismo día", "volviste por más."];
  if (days === 1) return ["Y al otro día", "ya estabas de vuelta."];
  return [`Y a los ${days} días`, "ya estabas de vuelta."];
}

/** Meta del desafío 2027 para quien entrenó poco: el doble, redondeado a 5. */
export function challenge2027(total: number): number {
  return Math.max(10, Math.ceil((total * 2) / 5) * 5);
}
