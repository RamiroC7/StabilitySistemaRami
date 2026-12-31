import type { Phase } from "./timeline";

/** Estado del reloj por tiempo. Es lo único que se guarda: la etapa se calcula con la hora. */
export interface TimedRun {
  /** Qué se está haciendo, con sus tiempos: si el plan cambió, no coincide. */
  block: string;
  /** Serie con la que se empezó, desde 0. */
  from: number;
  /** Milisegundos acumulados hasta la última vez que arrancó o se pausó. */
  elapsedMs: number;
  /** Hora en que arrancó, o null si está en pausa. */
  runningSince: number | null;
}

export type Cue = "warning" | "change" | null;

export function startRun(block: string, from: number, now: number): TimedRun {
  return { block, from, elapsedMs: 0, runningSince: now };
}

export function elapsedAt(run: TimedRun, now: number): number {
  return run.elapsedMs + (run.runningSince === null ? 0 : Math.max(0, now - run.runningSince));
}

export function pauseRun(run: TimedRun, now: number): TimedRun {
  return { ...run, elapsedMs: elapsedAt(run, now), runningSince: null };
}

export function resumeRun(run: TimedRun, now: number): TimedRun {
  return { ...run, elapsedMs: elapsedAt(run, now), runningSince: now };
}

/** Momentos en que termina cada etapa, en milisegundos desde el inicio. */
function phaseEnds(phases: Phase[]): number[] {
  let end = 0;
  return phases.map((phase) => (end += phase.seconds * 1000));
}

/** Pasa al comienzo de la etapa siguiente, sin cambiar si corre o está en pausa. */
export function skipPhase(run: TimedRun, phases: Phase[], now: number): TimedRun {
  const elapsed = elapsedAt(run, now);
  const next = phaseEnds(phases).find((end) => end > elapsed);
  if (next === undefined) return run;
  return { ...run, elapsedMs: next, runningSince: run.runningSince === null ? null : now };
}

const WARNING_SECONDS = [3, 2, 1];
/** Un salto mayor es que el alumno volvió a la app: esos avisos ya no sirven. */
const MAX_GAP_MS = 2000;

/** Aviso que corresponde al avanzar de `from` a `to` milisegundos. */
export function cueBetween(phases: Phase[], from: number, to: number): Cue {
  if (to - from > MAX_GAP_MS) return null;
  const isBetween = (moment: number): boolean => moment > from && moment <= to;
  const ends = phaseEnds(phases);
  if (ends.some(isBetween)) return "change";
  const hasWarning = ends.some((end, i) =>
    WARNING_SECONDS.some((seconds) => seconds < phases[i].seconds && isBetween(end - seconds * 1000)),
  );
  return hasWarning ? "warning" : null;
}
