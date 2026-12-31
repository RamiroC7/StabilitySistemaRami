import { useEffect, useEffectEvent, useState } from "react";
import { Timer, Play, Pause, SkipForward, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Exercise } from "@/features/training/types";
import { useTrainingStore, type CardioRun } from "@/features/training/store/trainingStore";
import { buildSeriesKey } from "@/features/training/utils/circuitUtils";
import { keepScreenOn } from "@/features/training/utils/screenWakeLock";
import { enableSound, playCue } from "@/features/training/utils/timerSounds";
import TimerRing from "@/features/training/components/TimerRing";
import { TIMER_BUTTON, TIMER_TONES } from "@/features/training/utils/timerTones";

const STATE_LABEL = { idle: "listo", running: "corriendo", paused: "en pausa", done: "completado" } as const;


interface CardioSeriesViewProps {
  exercise: Exercise;
  /** Marcó la última serie como lista: sigue con el próximo ejercicio. */
  onLastSeries: () => void;
}

type SeriesState = keyof typeof STATE_LABEL;

const TICK_MS = 250;

/** Cardio corrido: un reloj por serie. Va por la hora real, así que bloquear el teléfono no lo frena. */
export default function CardioSeriesView({ exercise, onLastSeries }: CardioSeriesViewProps) {
  const totalSeries = exercise.sets.length;
  const durationMin = exercise.cardioDurationMin ?? 1;
  const totalSeconds = durationMin * 60;
  const restSeconds = exercise.restSeconds;

  const seriesLog = useTrainingStore((s) => s.seriesLog);
  const markSetDone = useTrainingStore((s) => s.markSetDone);
  const cardioRun = useTrainingStore((s) => s.cardioRun);
  const setCardioRun = useTrainingStore((s) => s.setCardioRun);
  const [now, setNow] = useState(() => Date.now());

  const exerciseId = String(exercise.id);
  const run = cardioRun?.exerciseId === exerciseId ? cardioRun : null;
  const isDone = (index: number): boolean => !!seriesLog[buildSeriesKey(exercise.id, index)]?.done;
  const firstPending = exercise.sets.findIndex((_, i) => !isDone(i));
  const allDone = firstPending === -1;
  const isResting = run?.kind === "seriesRest";
  // Mientras descansa se sigue viendo la serie que terminó.
  const currentSeries = isResting ? firstPending - 1 : firstPending;

  const secondsLeft = (at: number): number => {
    if (!run) return totalSeconds;
    return run.endsAt === null ? run.remaining : Math.max(0, Math.ceil((run.endsAt - at) / 1000));
  };
  const remaining = secondsLeft(now);

  const runFor = (kind: CardioRun["kind"], seconds: number, from = Date.now()): void => {
    setNow(Date.now());
    setCardioRun({ exerciseId, kind, endsAt: from + seconds * 1000, remaining: seconds });
  };

  /** Marca la serie y arranca el descanso, contado desde que terminó. */
  const finishSeries = (at: number): void => {
    markSetDone(buildSeriesKey(exercise.id, firstPending));
    if (firstPending < totalSeries - 1 && restSeconds > 0) runFor("seriesRest", restSeconds, at);
    else setCardioRun(null);
  };

  const onTick = useEffectEvent(() => {
    if (!run || run.endsAt === null) return;
    const time = Date.now();
    if (time < run.endsAt) {
      if (secondsLeft(time) !== remaining) setNow(time);
      return;
    }
    playCue("change", useTrainingStore.getState().isTimerMuted);
    if (run.kind === "work") finishSeries(run.endsAt);
    else setCardioRun(null);
  });

  const isRunning = !!run && run.endsAt !== null;
  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => onTick(), TICK_MS);
    const allowScreenOff = keepScreenOn();
    return () => {
      clearInterval(interval);
      allowScreenOff();
    };
  }, [isRunning]);

  const startSeries = (): void => {
    enableSound();
    useTrainingStore.getState().stopRestTimer();
    runFor("work", remaining);
  };
  const pauseSeries = (): void => {
    if (run) setCardioRun({ ...run, endsAt: null, remaining: secondsLeft(Date.now()) });
  };
  const skipSeries = (): void => {
    const isLast = firstPending === totalSeries - 1;
    finishSeries(Date.now());
    if (isLast) onLastSeries();
  };
  const cancelRest = (): void => setCardioRun(null);

  const stateOf = (index: number): SeriesState => {
    if (isDone(index)) return "done";
    if (index !== firstPending || !run || isResting) return "idle";
    return run.endsAt === null ? "paused" : "running";
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
      {/* Header */}
      <div className={cn("flex items-center gap-2 px-4 py-3 text-xs font-bold uppercase tracking-wide", TIMER_TONES.work.strip)}>
        <Timer size={16} aria-hidden="true" />
        <p>
          Cardio · {durationMin} min × {totalSeries} {totalSeries === 1 ? "serie" : "series"}
        </p>
      </div>

      {/* Series list */}
      <div className="divide-y divide-slate-50 dark:divide-slate-800">
        {Array.from({ length: totalSeries }).map((_, i) => {
          const state = stateOf(i);
          const isActive = i === currentSeries;
          const isPast = state === "done";
          const isFuture = !isActive && !isPast;

          return (
            <div key={i}>
              {/* Serie row */}
              <div
                className={cn(
                  "px-4 py-4 transition-colors",
                  isActive && !isPast && TIMER_TONES.work.card,
                  isPast && "bg-emerald-50/40 dark:bg-emerald-900/10",
                  isFuture && "opacity-50",
                )}
              >
                {/* Serie header */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    {isPast ? (
                      <CheckCircle2 size={18} className="text-emerald-500" />
                    ) : (
                      <span className="w-6 h-6 rounded-full border-2 border-slate-300 dark:border-slate-600 flex items-center justify-center">
                        <span className="text-xs font-bold text-slate-400">{i + 1}</span>
                      </span>
                    )}
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                      Serie {i + 1}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">
                    {durationMin} min
                  </span>
                </div>

                {/* Active series content */}
                {isActive && !isPast && (
                  <div className="space-y-4">
                    {/* Clock */}
                    <TimerRing
                      remaining={remaining}
                      total={totalSeconds}
                      tone="work"
                      label={STATE_LABEL[state]}
                    />

                    {/* Controls */}
                    <div className="flex gap-2 max-w-xs mx-auto">
                      {state === "idle" && (
                        <button
                          onClick={startSeries}
                          className={cn("flex-1", TIMER_BUTTON.primary)}
                        >
                          <Play size={18} />
                          Iniciar Serie
                        </button>
                      )}

                      {state === "running" && (
                        <>
                          <button
                            onClick={pauseSeries}
                            className={cn("flex-1", TIMER_BUTTON.neutral)}
                          >
                            <Pause size={18} />
                            Pausar
                          </button>
                          <button
                            onClick={skipSeries}
                            title="Marcar como hecho"
                            className={cn("px-4", TIMER_BUTTON.primary)}
                          >
                            <SkipForward size={16} />
                            Listo
                          </button>
                        </>
                      )}

                      {state === "paused" && (
                        <>
                          <button
                            onClick={startSeries}
                            className={cn("flex-1", TIMER_BUTTON.primary)}
                          >
                            <Play size={18} />
                            Reanudar
                          </button>
                          <button
                            onClick={skipSeries}
                            title="Marcar como hecho"
                            className={cn("px-4", TIMER_BUTTON.neutral)}
                          >
                            <SkipForward size={16} />
                            Listo
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {/* Completed badge */}
                {isPast && (
                  <div className="flex items-center justify-center gap-2 py-1">
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      ✓ Completada
                    </span>
                  </div>
                )}
              </div>

              {/* Rest timer between series */}
              {isResting && i === currentSeries && restSeconds > 0 && (
                <div className={cn("px-4 py-4 text-center border-t", TIMER_TONES.seriesRest.card)}>
                  <p className={cn("inline-block rounded-full px-5 py-1.5 mb-3 text-xl font-black leading-tight", TIMER_TONES.seriesRest.badge)}>
                    Descansá
                  </p>
                  <TimerRing remaining={remaining} total={restSeconds} tone="seriesRest" label="corriendo" />
                  <button type="button" onClick={cancelRest} className={cn("px-6 mx-auto mt-4", TIMER_BUTTON.neutral)}>
                    <SkipForward size={16} aria-hidden="true" />
                    Saltar descanso
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* All done banner */}
      {allDone && (
        <div className="flex items-center justify-center gap-2.5 bg-emerald-50 dark:bg-emerald-900/20 px-4 py-3 border-t border-emerald-100 dark:border-emerald-900/30">
          <CheckCircle2 size={16} className="text-emerald-500" />
          <p className="text-[12px] font-bold text-emerald-700 dark:text-emerald-400">
            ¡Cardio completado! Pasá al siguiente ejercicio.
          </p>
        </div>
      )}
    </div>
  );
}
