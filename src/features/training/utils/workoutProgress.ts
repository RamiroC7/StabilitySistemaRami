import type { Exercise, SeriesLog } from "@/features/training/types";
import { buildSeriesKey, getCircuitBounds } from "./circuitUtils";

function isSetDone(exercise: Exercise, setIndex: number, log: SeriesLog): boolean {
  return !!log[buildSeriesKey(exercise.id, setIndex)]?.done;
}

/** Series hechas de un ejercicio. */
export function doneSetsCount(exercise: Exercise, log: SeriesLog): number {
  return exercise.sets.filter((_, i) => isSetDone(exercise, i, log)).length;
}

/** Series del día que quedaron sin marcar. */
export function pendingSetsCount(exercises: Exercise[], log: SeriesLog): number {
  return exercises.reduce((total, ex) => total + ex.sets.length - doneSetsCount(ex, log), 0);
}

/**
 * Qué ejercicio del circuito toca: el primero sin marcar de la ronda más atrasada.
 * null si ya está todo hecho.
 */
export function nextInCircuit(circuit: Exercise[], log: SeriesLog): number | null {
  const rounds = Math.max(0, ...circuit.map((ex) => ex.sets.length));
  for (let round = 0; round < rounds; round++) {
    const index = circuit.findIndex((ex) => round < ex.sets.length && !isSetDone(ex, round, log));
    if (index !== -1) return index;
  }
  return null;
}

/**
 * Dónde seguir: el ejercicio en el que quedó, o el próximo con algo sin marcar
 * (dando la vuelta). null si está todo hecho.
 */
export function resumeIndex(exercises: Exercise[], log: SeriesLog, from: number): number | null {
  for (let step = 0; step < exercises.length; step++) {
    const index = (from + step) % exercises.length;
    const bounds = getCircuitBounds(exercises, index);
    if (bounds) {
      const next = nextInCircuit(bounds.circuitExercises, log);
      if (next !== null) return bounds.circuitStartIndex + next;
    } else if (doneSetsCount(exercises[index], log) < exercises[index].sets.length) {
      return index;
    }
  }
  return null;
}
