import type { ExerciseLogInput } from "@/hooks/useWorkoutCompletions";
import type { Exercise, SeriesLog, WorkoutDay } from "@/features/training/types";
import { buildSeriesKey } from "./circuitUtils";

export interface SetDetail {
  set_number: number;
  target_reps: string;
  actual_reps: string | null;
  kg: number | null;
}

/**
 * Repeticiones planeadas, si son una cantidad clara: "10", "12 lado", o el menor
 * de un rango ("10-12"). null para "Max", "RIR 2", tiempos o series combinadas.
 */
function plannedReps(target: string): string | null {
  const match = /^(\d+)(?:\s*[-/]\s*(\d+))?\s*(?:lado)?$/i.exec(target.trim());
  if (!match) return null;
  const reps = Math.min(Number(match[1]), Number(match[2] ?? match[1]));
  return reps > 0 ? String(reps) : null;
}

/**
 * Pesos de un ejercicio para guardar, o null si no hay ninguno. Si faltan las
 * repeticiones se toman las planeadas. Un ejercicio por tiempo no tiene: va
 * `null`, para que los cálculos de fuerza no lean los segundos como repeticiones.
 */
export function buildSetsDetail(
  exercise: Exercise,
  entryOf: (setIndex: number) => { kg: string; reps: string } | undefined,
): SetDetail[] | null {
  const isTimed = !!exercise.timing;
  const sets = exercise.sets.map((set, i): SetDetail => {
    const entry = entryOf(i);
    const kg = entry?.kg ? parseFloat(entry.kg.replace(",", ".")) : null;
    const estimatedReps = kg !== null && kg > 0 ? plannedReps(set.targetReps) : null;
    return {
      set_number: set.setNumber,
      target_reps: set.targetReps,
      actual_reps: isTimed ? null : entry?.reps || estimatedReps,
      kg,
    };
  });
  return sets.some((set) => set.kg !== null && set.kg > 0) ? sets : null;
}

/** Si es un resumen de tiempos (`40" x 20"`) y no una cantidad de repeticiones. */
export function isTimeSummary(reps: string | null | undefined): boolean {
  return /['"]/.test(reps ?? "");
}

/** "10 reps", o los tiempos sin unidad (`40" x 20"`). */
export function repsLabel(reps: string | null | undefined, unit: string): string {
  return isTimeSummary(reps) ? `${reps}` : `${reps ?? ""}${unit}`;
}

/** Pesos del día, para guardarlos junto con el entrenamiento. */
export function buildExerciseLogs(day: WorkoutDay, dayNumber: number, log: SeriesLog): ExerciseLogInput[] {
  return day.exercises.flatMap((ex) => {
    if (!ex.writeWeight) return [];
    const setsDetail = buildSetsDetail(ex, (i) => log[buildSeriesKey(ex.id, i)]);
    if (!setsDetail) return [];
    return {
      exerciseId: String(ex.id),
      exerciseName: ex.name,
      planDayNumber: dayNumber,
      planDayName: day.name,
      series: ex.sets.length,
      setsDetail,
    };
  });
}
