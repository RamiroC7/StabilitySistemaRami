import type { ExerciseTiming } from "@/lib/exerciseTiming";

export const REST_KIND_OPTIONS: { value: ExerciseTiming["restKind"]; label: string }[] = [
  { value: "pausa", label: "Pausa" },
  { value: "suave", label: "Suave" },
];

export const FIELD_LABEL_CLASS = "text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide";
