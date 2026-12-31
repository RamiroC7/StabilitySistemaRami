import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, LayoutList, PlayCircle, RotateCcw, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTrainingStore } from "@/features/training/store/trainingStore";
import type { Exercise } from "@/features/training/types";
import { buildSeriesKey, formatCarga, formatTarget } from "@/features/training/utils/circuitUtils";
import { buildTimeline, totalSeconds } from "@/features/training/utils/timeline";
import { durationText, explainBlock } from "@/features/training/utils/timingText";
import { useTimedPlayer } from "@/features/training/hooks/useTimedPlayer";
import TimedPlayer from "@/features/training/TimedPlayer";
import CoachContactButton from "@/features/training/CoachContactButton";

interface ExerciseDetailTimedProps {
  dayExercises: Exercise[];
  /** Número de día del plan. */
  dayNumber: string | number;
  /** Primer y último ejercicio del bloque (el mismo, si no es un circuito). */
  startIndex: number;
  endIndex: number;
  /** Va a un ejercicio del día; más allá del último, termina el entrenamiento. */
  onGoTo: (index: number) => void;
}

/** Qué hay que hacer, en pasos, antes de empezar. */
function HowTo({ steps, duration }: { steps: string[]; duration: string }) {
  return (
    <section className="rounded-2xl border border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-900 p-4 shadow-sm">
      <h2 className="text-base font-bold text-slate-900 dark:text-white">Cómo se hace</h2>
      <ol className="mt-3 space-y-3">
        {steps.map((step, i) => (
          <li key={step} className="flex gap-3 text-[15px] leading-snug text-slate-700 dark:text-slate-200">
            {steps.length > 1 && (
              <span
                aria-hidden="true"
                className="shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary dark:bg-blue-500/20 dark:text-blue-300 text-xs font-bold flex items-center justify-center"
              >
                {i + 1}
              </span>
            )}
            <span className="pt-0.5">{step}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-sm leading-snug text-slate-500 dark:text-slate-400">
        {duration}. El reloj te va diciendo qué hacer y te avisa con un sonido: vos solo seguilo.
      </p>
    </section>
  );
}

/** "Usá 8 kg", o la indicación del profe tal cual si no son kilos. */
function loadText(carga: string | undefined): string | null {
  if (!carga || carga === "-") return null;
  const text = formatCarga(carga);
  return text.endsWith("kg") ? `Usá ${text}` : `Carga: ${text}`;
}

/** Circuito por tiempo, o ejercicio suelto con intervalos: un solo reloj lleva todo. */
export default function ExerciseDetailTimed({ dayExercises, dayNumber, startIndex, endIndex, onGoTo }: ExerciseDetailTimedProps) {
  const navigate = useNavigate();
  const { dayId } = useParams<{ dayId: string }>();
  const seriesLog = useTrainingStore((s) => s.seriesLog);
  const markSetDone = useTrainingStore((s) => s.markSetDone);
  const updateSeriesLog = useTrainingStore((s) => s.updateSeriesLog);

  const exercises = useMemo(() => dayExercises.slice(startIndex, endIndex + 1), [dayExercises, startIndex, endIndex]);
  const series = exercises[0].sets.length;
  const restBetweenSeries = exercises[exercises.length - 1].restSeconds;
  const isCircuit = exercises[0].timing?.scope === "circuit";
  const hasNext = endIndex + 1 < dayExercises.length;

  const isSeriesDone = (index: number): boolean =>
    exercises.every((ex) => seriesLog[buildSeriesKey(ex.id, index)]?.done);
  const firstPending = exercises[0].sets.findIndex((_, i) => !isSeriesDone(i));
  const isFinished = firstPending === -1;
  const from = Math.max(firstPending, 0);

  const player = useTimedPlayer({
    exercises,
    series,
    restBetweenSeries,
    from,
    to: series,
    onSeriesDone: (index) => {
      const { seriesLog: log } = useTrainingStore.getState();
      for (const ex of exercises) {
        const key = buildSeriesKey(ex.id, index);
        if (!log[key]?.done) markSetDone(key);
      }
    },
    onFinish: () => {},
  });

  const { phase, status } = player;
  const isMoving = status === "running" && (phase?.kind === "work" || phase?.kind === "prep");
  const hasStarted = status !== "idle" || from > 0 || isFinished;
  const goToList = () => navigate(`/entrenamiento/dia/${dayId}`);

  return (
    <div className="flex flex-col h-[100dvh] overflow-hidden bg-[#f7f9fc] dark:bg-slate-950">
      <div className="bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 px-4 pt-12 pb-4 safe-area-pt w-full shrink-0 z-10">
        <div className="max-w-lg mx-auto w-full">
          <div className="flex items-center gap-3">
            <button
              onClick={goToList}
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              title="Ver lista del día"
              aria-label="Volver al día"
            >
              <ArrowLeft size={20} />
            </button>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-0.5">Día {dayNumber}</p>
              <h1 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                {isCircuit ? `Circuito ${exercises[0].circuit_group}` : exercises[0].name}
              </h1>
            </div>
            <button
              onClick={goToList}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <LayoutList size={14} aria-hidden="true" />
              Lista
            </button>
          </div>
          <div className="flex gap-1.5 mt-4" aria-hidden="true">
            {exercises[0].sets.map((set, i) => (
              <div
                key={set.setNumber}
                className={cn(
                  "h-1 rounded-full flex-1 bg-slate-200 dark:bg-slate-700",
                  i === from && "bg-primary dark:bg-primary",
                  isSeriesDone(i) && "bg-emerald-400 dark:bg-emerald-400",
                )}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-none px-4 py-4 max-w-lg mx-auto w-full">
        <div className="min-h-[calc(100%+1px)] space-y-4">
          {status === "idle" && !isFinished && (
            <HowTo
              steps={explainBlock(exercises, series, restBetweenSeries)}
              duration={durationText(totalSeconds(buildTimeline(exercises, series, restBetweenSeries)))}
            />
          )}

          {status === "idle" && isFinished && (
            <p className="flex items-center gap-2 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-bold px-4 py-4">
              <CheckCircle2 size={20} aria-hidden="true" />
              {isCircuit ? "¡Circuito completado!" : "¡Ejercicio completado!"}
            </p>
          )}
          {status === "idle" && isFinished && !player.needsConfirm ? (
            <button
              type="button"
              onClick={player.start}
              className="w-full flex items-center justify-center gap-2 text-sm font-semibold text-slate-500 dark:text-slate-400 min-h-[44px]"
            >
              <RotateCcw size={16} aria-hidden="true" />
              Hacerlo de nuevo
            </button>
          ) : (
            <TimedPlayer
              player={player}
              exercises={exercises}
              series={series}
              startLabel={from > 0 ? `Iniciar vuelta ${from + 1}` : "Iniciar"}
            />
          )}

          <div className="space-y-3">
            {exercises.map((ex, i) => {
              const isCurrent = phase?.exercise === i && exercises.length > 1;
              return (
                <div
                  key={ex.id}
                  className={cn(
                    "rounded-2xl border p-4 shadow-sm",
                    isCurrent
                      ? "border-primary bg-primary/5 dark:bg-primary/10 ring-2 ring-primary/20"
                      : "border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-900",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                        {isCircuit && `${i + 1}. `}
                        {ex.name}
                      </h2>
                      <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{formatTarget(ex)}</p>
                      {loadText(ex.carga) && (
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mt-1">{loadText(ex.carga)}</p>
                      )}
                    </div>
                    {ex.videoUrl && (
                      <a
                        href={ex.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Ver video de ${ex.name}`}
                        className="shrink-0 w-10 h-10 -m-1.5 flex items-center justify-center text-primary"
                      >
                        <PlayCircle size={20} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                  {ex.instructions && (
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">{ex.instructions}</p>
                  )}
                  {ex.writeWeight && (
                    <div className="mt-3">
                      {isMoving || !hasStarted ? (
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          En los descansos vas a poder anotar cuántos kilos usaste.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-3">
                          <p className="w-full text-sm font-semibold text-slate-700 dark:text-slate-200">
                            ¿Cuántos kilos usaste?
                          </p>
                          {ex.sets.map((set, setIndex) => {
                            const key = buildSeriesKey(ex.id, setIndex);
                            return (
                              <label key={key} className="text-xs text-slate-500 dark:text-slate-400">
                                Vuelta {set.setNumber}
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  aria-label={`Peso de ${ex.name}, vuelta ${set.setNumber} (kg)`}
                                  value={seriesLog[key]?.kg ?? ""}
                                  onChange={(e) => updateSeriesLog(key, "kg", e.target.value)}
                                  className="block w-20 min-h-[44px] mt-1 text-center text-base font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                                />
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 px-4 py-3 safe-area-pb w-full shrink-0 z-10">
        <div className="max-w-lg mx-auto w-full flex gap-2">
          <button
            onClick={() => onGoTo(startIndex - 1)}
            disabled={startIndex === 0}
            title="Ejercicio anterior"
            aria-label="Ejercicio anterior"
            className="flex items-center justify-center py-3.5 rounded-2xl min-h-[52px] border px-4 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] transition-all"
          >
            <ArrowLeft size={18} />
          </button>
          <button
            onClick={() => onGoTo(endIndex + 1)}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 font-bold text-sm py-3.5 rounded-2xl active:scale-[0.98] transition-all min-h-[52px]",
              // Hasta terminar, lo principal es el reloj: seguir de largo queda en segundo plano.
              isFinished
                ? "bg-primary text-white shadow-lg shadow-primary/30 hover:bg-primary-hover"
                : "bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200",
            )}
          >
            {hasNext ? <ArrowRight size={18} aria-hidden="true" /> : <Trophy size={18} aria-hidden="true" />}
            {hasNext ? "Siguiente Ejercicio" : "Finalizar Entrenamiento"}
          </button>
        </div>
      </div>

      <CoachContactButton />
    </div>
  );
}
