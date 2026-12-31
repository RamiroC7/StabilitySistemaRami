import type { PlanExercise } from "@/lib/types";
import { formatSeconds, parseSeconds, type DraftTiming } from "@/lib/exerciseTiming";
import {
  addSegment,
  draftSegmentSeconds,
  removeSegment,
  setExerciseTimed,
  updateExerciseTiming,
  updateSegment,
} from "./planTiming";
import OptionToggle from "./OptionToggle";
import TimeField from "./TimeField";
import { FIELD_LABEL_CLASS, REST_KIND_OPTIONS } from "./timingLabels";

interface ExerciseTimingPanelProps {
  exerciseId: string;
  timing: DraftTiming;
  updateExercises: (updater: (prev: PlanExercise[]) => PlanExercise[]) => void;
}

const parseCount = (text: string): number | null => (/^\d+$/.test(text.trim()) ? Number(text) : null);

/** Minutos escritos como "5" o "2,5" (o con unidad: 1'30"), en segundos. */
function parseMinutes(text: string): number | null {
  const value = text.trim().replace(",", ".");
  return /^\d+(\.\d+)?$/.test(value) ? Math.round(Number(value) * 60) : parseSeconds(value);
}

const formatMinutes = (seconds: number): string => String(Math.round((seconds / 60) * 100) / 100).replace(".", ",");

function durationText({ segments, segmentsAre }: DraftTiming): string {
  const durations = segments.map(draftSegmentSeconds);
  if (durations.some((seconds) => seconds === null)) return "Completá los tiempos para ver la duración";
  const seconds = durations as number[];
  if (segmentsAre === "series") return seconds.map((s, i) => `Serie ${i + 1}: ${formatSeconds(s)}`).join(" · ");
  return `${formatSeconds(seconds.reduce((sum, s) => sum + s, 0))} por serie`;
}

/** Intervalos de un solo ejercicio: uno o más tramos de trabajo y pausa. */
export default function ExerciseTimingPanel({ exerciseId, timing, updateExercises }: ExerciseTimingPanelProps) {
  const hasSeveral = timing.segments.length > 1;
  const restName = timing.restKind === "suave" ? "Suave" : "Pausa";

  return (
    <div className="px-6 py-3 space-y-3 bg-blue-50/40 dark:bg-blue-950/20 border-t border-blue-100 dark:border-blue-900/60">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <OptionToggle
          label="Qué hace el alumno en la pausa"
          value={timing.restKind}
          options={REST_KIND_OPTIONS}
          onChange={(restKind) => updateExercises((prev) => updateExerciseTiming(prev, exerciseId, { restKind }))}
        />
        <div className="flex items-center gap-2">
          <span className={FIELD_LABEL_CLASS}>Empieza con:</span>
          <OptionToggle
            label="Empieza con"
            value={timing.startWith}
            options={[
              { value: "work", label: "Trabajo" },
              { value: "rest", label: restName },
            ]}
            onChange={(startWith) => updateExercises((prev) => updateExerciseTiming(prev, exerciseId, { startWith }))}
          />
        </div>
        {hasSeveral && (
          <div className="flex items-center gap-2">
            <span className={FIELD_LABEL_CLASS}>Tramos:</span>
            <OptionToggle
              label="Cómo se hacen los tramos"
              value={timing.segmentsAre}
              options={[
                { value: "tramos", label: "Seguidos" },
                { value: "series", label: "Uno por serie" },
              ]}
              onChange={(segmentsAre) =>
                updateExercises((prev) => updateExerciseTiming(prev, exerciseId, { segmentsAre }))
              }
            />
          </div>
        )}
      </div>

      {timing.segments.map((segment, index) => {
        const name = `del tramo ${index + 1}`;
        const seconds = draftSegmentSeconds(segment);
        const update = (patch: Parameters<typeof updateSegment>[3]) =>
          updateExercises((prev) => updateSegment(prev, exerciseId, index, patch));
        return (
          <div key={index} className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {hasSeveral && (
              <span className="w-14 text-xs font-bold text-primary">
                {timing.segmentsAre === "series" ? "Serie" : "Tramo"} {index + 1}
              </span>
            )}
            <label className="flex items-center gap-2">
              <span className={FIELD_LABEL_CLASS}>Trabajo</span>
              <TimeField label={`Trabajo ${name}`} required value={segment.work} placeholder={'20"'} className="w-16" onChange={(work) => update({ work })} />
            </label>
            <label className="flex items-center gap-2">
              <span className={FIELD_LABEL_CLASS}>{restName}</span>
              <TimeField label={`Pausa ${name}`} value={segment.rest} placeholder={'40"'} className="w-16" onChange={(rest) => update({ rest })} />
            </label>
            <label className="flex items-center gap-2">
              <span className={FIELD_LABEL_CLASS}>Durante</span>
              <TimeField
                label={`Minutos ${name}`}
                required
                value={segment.target ?? seconds}
                parse={parseMinutes}
                format={formatMinutes}
                placeholder="5"
                className="w-14"
                onChange={(target) => update({ target })}
              />
              <span className="text-xs text-gray-500 dark:text-gray-400">min, o</span>
            </label>
            <label className="flex items-center gap-2">
              <TimeField
                label={`Repeticiones ${name}`}
                required
                value={segment.reps}
                parse={parseCount}
                format={String}
                placeholder="5"
                className="w-14"
                onChange={(reps) => update({ reps })}
              />
              <span className="text-xs text-gray-500 dark:text-gray-400">veces</span>
            </label>
            {seconds !== null && segment.target != null && segment.target !== seconds && (
              <span className="text-xs text-amber-700 dark:text-amber-300">Queda en {formatSeconds(seconds)}</span>
            )}
            {hasSeveral && (
              <button
                type="button"
                onClick={() => updateExercises((prev) => removeSegment(prev, exerciseId, index))}
                aria-label={`Quitar tramo ${index + 1}`}
                className="text-gray-400 hover:text-red-500 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
              </button>
            )}
          </div>
        );
      })}

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <button
          type="button"
          onClick={() => updateExercises((prev) => addSegment(prev, exerciseId))}
          className="flex items-center gap-1 text-xs font-bold text-primary hover:underline"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">add</span>
          Agregar tramo
        </button>
        <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">{durationText(timing)}</span>
        <button
          type="button"
          onClick={() => updateExercises((prev) => setExerciseTimed(prev, exerciseId, false))}
          className="ml-auto text-xs font-semibold text-gray-500 dark:text-gray-400 hover:text-red-500"
        >
          Quitar tiempos
        </button>
      </div>
    </div>
  );
}
