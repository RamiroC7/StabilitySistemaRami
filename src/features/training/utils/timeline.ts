import type { ExerciseTiming } from "@/lib/exerciseTiming";

export type PhaseKind = "prep" | "work" | "rest" | "seriesRest";

export interface Phase {
  kind: PhaseKind;
  seconds: number;
  /** Posición del ejercicio dentro del bloque. En un descanso, el que viene. */
  exercise: number;
  /** Serie, desde 0. En el descanso entre series, la que viene. */
  series: number;
}

export interface TimedExercise {
  timing?: ExerciseTiming | null;
  cardioDurationMin?: number;
}

/** Cuenta previa, para acomodarse antes de arrancar. */
export const PREP_SECONDS = 10;

/** Trabajo y pausas de un ejercicio en una serie, en orden. */
function exercisePhases(ex: TimedExercise, exercise: number, series: number): Phase[] {
  if (!ex.timing) {
    return [{ kind: "work", seconds: (ex.cardioDurationMin ?? 0) * 60, exercise, series }];
  }
  const { segments, segmentsAre, startWith } = ex.timing;
  const own = segmentsAre === "series" ? [segments[Math.min(series, segments.length - 1)]] : segments;
  return own.flatMap((segment) => {
    const work: Phase = { kind: "work", seconds: segment.work, exercise, series };
    const rest: Phase = { kind: "rest", seconds: segment.rest, exercise, series };
    const pair = startWith === "rest" ? [rest, work] : [work, rest];
    return Array.from({ length: segment.reps }, () => pair.map((phase) => ({ ...phase }))).flat();
  });
}

/**
 * Todas las etapas de un bloque por tiempo: cuenta previa, una vuelta a los
 * ejercicios por serie y el descanso entre series. `range` recorta las series
 * que se corren (para retomar, o para una sola ronda de un circuito de fuerza).
 */
export function buildTimeline(
  exercises: TimedExercise[],
  series: number,
  restBetweenSeries: number,
  range: { from: number; to: number } = { from: 0, to: Math.max(series, 1) },
): Phase[] {
  const lastSeries = Math.max(series, 1) - 1;
  const phases: Phase[] = [{ kind: "prep", seconds: PREP_SECONDS, exercise: 0, series: range.from }];

  for (let s = range.from; s < range.to; s++) {
    const round = exercises
      .flatMap((ex, i) => exercisePhases(ex, i, s))
      .filter((phase) => phase.seconds > 0);
    // Después del último trabajo no hay nada que esperar, salvo ritmo suave.
    const last = round[round.length - 1];
    if (s === lastSeries && last?.kind === "rest" && exercises[last.exercise].timing?.restKind !== "suave") {
      round.pop();
    }
    phases.push(...round);
    if (s < range.to - 1 && restBetweenSeries > 0) {
      phases.push({ kind: "seriesRest", seconds: restBetweenSeries, exercise: 0, series: s + 1 });
    }
  }

  // En una pausa lo que importa es el ejercicio que viene.
  for (let i = phases.length - 2; i >= 0; i--) {
    if (phases[i].kind === "rest") phases[i].exercise = phases[i + 1].exercise;
  }
  return phases;
}

/** Etapa y segundos restantes a los `elapsedMs` de iniciar. null = terminó. */
export function locatePhase(phases: Phase[], elapsedMs: number): { index: number; remaining: number } | null {
  let end = 0;
  for (let index = 0; index < phases.length; index++) {
    end += phases[index].seconds * 1000;
    if (elapsedMs < end) return { index, remaining: Math.ceil((end - elapsedMs) / 1000) };
  }
  return null;
}

/** Duración de la primera serie, con la pausa del último ejercicio. */
export function seriesSeconds(exercises: TimedExercise[]): number {
  return exercises.flatMap((ex, i) => exercisePhases(ex, i, 0)).reduce((sum, phase) => sum + phase.seconds, 0);
}

/** Duración total, sin la cuenta previa. */
export function totalSeconds(phases: Phase[]): number {
  return phases.reduce((sum, phase) => sum + (phase.kind === "prep" ? 0 : phase.seconds), 0);
}

/** Series terminadas a los `elapsedMs`. El descanso entre series no cuenta como parte de la serie. */
export function completedSeries(phases: Phase[], elapsedMs: number): number[] {
  const ends = new Map<number, number>();
  let end = 0;
  for (const phase of phases) {
    end += phase.seconds * 1000;
    if (phase.kind !== "seriesRest") ends.set(phase.series, end);
  }
  return [...ends].filter(([, seriesEnd]) => elapsedMs >= seriesEnd).map(([series]) => series);
}
