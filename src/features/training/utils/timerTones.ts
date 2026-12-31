import type { PhaseKind } from "./timeline";

interface TimerTone {
  /** Tarjeta: borde y fondo suave. */
  card: string;
  /** Franja de arriba. */
  strip: string;
  /** Cartel con lo que hay que hacer: el color se tiene que ver de lejos. */
  badge: string;
  ring: string;
  label: string;
}

/** Colores de los relojes del alumno: verde al hacer, amarillo al descansar, azul entre vueltas. */
export const TIMER_TONES: Record<PhaseKind, TimerTone> = {
  prep: {
    card: "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900",
    strip: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200",
    badge: "bg-slate-600 text-white",
    ring: "stroke-slate-500",
    label: "text-slate-600 dark:text-slate-300",
  },
  work: {
    card: "border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40",
    strip: "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-200",
    badge: "bg-emerald-700 text-white",
    ring: "stroke-emerald-600 dark:stroke-emerald-500",
    label: "text-emerald-700 dark:text-emerald-400",
  },
  rest: {
    card: "border-amber-300 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40",
    strip: "bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200",
    badge: "bg-amber-400 text-amber-950",
    ring: "stroke-amber-400",
    label: "text-amber-800 dark:text-amber-300",
  },
  seriesRest: {
    card: "border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40",
    strip: "bg-blue-100 dark:bg-blue-900/50 text-blue-900 dark:text-blue-200",
    badge: "bg-blue-700 text-white",
    ring: "stroke-blue-600 dark:stroke-blue-500",
    label: "text-blue-700 dark:text-blue-300",
  },
};

const BUTTON =
  "flex items-center justify-center gap-2 font-bold text-sm py-3 rounded-xl active:scale-[0.98] transition-all min-h-[48px]";

export const TIMER_BUTTON = {
  primary: `${BUTTON} bg-emerald-700 hover:bg-emerald-800 text-white shadow-sm`,
  neutral: `${BUTTON} bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700`,
} as const;
