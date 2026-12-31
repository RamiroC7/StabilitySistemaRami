// Database types for exercise planning
import type { DraftTiming } from "./exerciseTiming";

export interface ExerciseStage {
  id: string;
  name: string;
  display_order: number;
  color: string;
  created_at: string;
  updated_at: string;
}

export interface PlanExercise {
  id: string;
  day_id: string;
  stage_id: string;
  stage_name?: string;
  exercise_name: string;
  video_url?: string | null;
  series: number | string;
  reps: string;
  carga: string;
  pause: string;
  notes: string;
  order: number;
  write_weight?: boolean;
  cardio_duration_min?: number | string;
  circuit_group?: string | null;
  /** Tiempos, si se hace por tiempo. Mientras se edita puede estar incompleto. */
  timing?: DraftTiming | null;
  /** Lo que tenía antes de pasar a "Por tiempo". Solo del planificador: no se guarda. */
  timing_backup?: Pick<PlanExercise, "reps" | "carga" | "pause" | "cardio_duration_min">;
}
