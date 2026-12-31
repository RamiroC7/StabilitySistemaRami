import type { PlanExercise } from "@/lib/types";
import { formatSeconds, parseTiming } from "@/lib/exerciseTiming";
import { buildTimeline, seriesSeconds, totalSeconds } from "@/features/training/utils/timeline";
import { circuitRestSeconds, headerTiming, updateCircuitTiming } from "./planTiming";
import OptionToggle from "./OptionToggle";
import TimeField from "./TimeField";
import { FIELD_LABEL_CLASS, REST_KIND_OPTIONS } from "./timingLabels";

interface CircuitTimingFieldsProps {
  exercises: PlanExercise[];
  updateExercises: (updater: (prev: PlanExercise[]) => PlanExercise[]) => void;
}

/** "5' por serie" y "10'40" en total", o null si todavía falta algún tiempo. */
function circuitDuration(exercises: PlanExercise[]): { series: string; total: string } | null {
  const timed = exercises.map((ex) => ({ timing: parseTiming(ex.timing) }));
  const rest = circuitRestSeconds(exercises[0].pause);
  if (rest === null || timed.some((ex) => !ex.timing)) return null;
  const series = Number(exercises[0].series) || 1;
  return {
    series: formatSeconds(seriesSeconds(timed)),
    total: formatSeconds(totalSeconds(buildTimeline(timed, series, rest))),
  };
}

/** Tiempos de todo el circuito, en su encabezado. */
export default function CircuitTimingFields({ exercises, updateExercises }: CircuitTimingFieldsProps) {
  const timing = headerTiming(exercises);
  if (!timing) return null;
  const ids = exercises.map((ex) => ex.id);
  const { work, rest } = timing.segments[0];
  const duration = circuitDuration(exercises);

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2.5 bg-blue-50/30 dark:bg-blue-950/30 border-b border-blue-100 dark:border-blue-900/60">
      <div className="flex items-center gap-2">
        <span className={FIELD_LABEL_CLASS}>Trabajo:</span>
        <TimeField
          label="Trabajo del circuito"
          required
          value={work}
          placeholder={'40"'}
          onChange={(value) => updateExercises((prev) => updateCircuitTiming(prev, ids, { work: value }))}
          className="w-16"
        />
      </div>
      <div className="flex items-center gap-2">
        <span className={FIELD_LABEL_CLASS}>Pausa:</span>
        <TimeField
          label="Pausa del circuito"
          value={rest}
          placeholder={'20"'}
          onChange={(value) => updateExercises((prev) => updateCircuitTiming(prev, ids, { rest: value }))}
          className="w-16"
        />
        <OptionToggle
          label="Qué hace el alumno en la pausa"
          value={timing.restKind}
          options={REST_KIND_OPTIONS}
          onChange={(restKind) => updateExercises((prev) => updateCircuitTiming(prev, ids, { restKind }))}
        />
      </div>
      <p className="text-xs font-semibold text-gray-600 dark:text-gray-300 flex items-center gap-1.5">
        <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">timer</span>
        {duration ? (
          <>
            <span>{duration.series} por serie</span>·<span>{duration.total} en total</span>
          </>
        ) : (
          "Completá los tiempos para ver la duración"
        )}
      </p>
    </div>
  );
}
