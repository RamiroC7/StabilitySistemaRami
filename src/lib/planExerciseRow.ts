import type { DraftTiming } from "./exerciseTiming";
import type { PlanExercise } from "./types";

type RowSource = Pick<
  PlanExercise,
  "exercise_name" | "video_url" | "series" | "reps" | "carga" | "pause" | "write_weight" | "circuit_group"
> & {
  stage_id: string | null;
  stage_name?: string | null;
  notes: string | null;
  cardio_duration_min?: number | string | null;
  timing?: DraftTiming | null;
};

/** Lo que se guarda de un ejercicio, igual al crear, editar o duplicar un plan. */
export function toExerciseRow(ex: RowSource) {
  const cardioMinutes = ex.cardio_duration_min;
  return {
    stage_id: ex.stage_id || null,
    stage_name: ex.stage_name || "-",
    exercise_name: ex.exercise_name,
    video_url: ex.video_url || null,
    series: typeof ex.series === "number" ? ex.series : parseInt(ex.series) || 0,
    reps: ex.reps || "-",
    carga: ex.carga || "-",
    pause: ex.pause || "-",
    notes: ex.notes || null,
    write_weight: ex.write_weight ?? false,
    cardio_duration_min: cardioMinutes == null || cardioMinutes === "" ? null : Number(cardioMinutes),
    circuit_group: ex.circuit_group || null,
    timing: ex.timing ?? null,
  };
}
