import { useState, useEffect, useRef, useCallback } from "react";
import { Timer, Play, Pause, SkipForward, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Exercise } from "@/features/training/types";
import TimerRing from "@/features/training/components/TimerRing";
import { TIMER_BUTTON, TIMER_TONES } from "@/features/training/utils/timerTones";

const STATE_LABEL = { idle: "listo", running: "corriendo", paused: "en pausa", done: "completado" } as const;


// ─── Main component ───────────────────────────────────────────────────────────

interface CardioSeriesViewProps {
  exercise: Exercise;
}

type SeriesState = "idle" | "running" | "paused" | "done";

export default function CardioSeriesView({ exercise }: CardioSeriesViewProps) {
  const totalSeries = exercise.sets.length;
  const durationMin = exercise.cardioDurationMin ?? 1;
  const totalSeconds = durationMin * 60;
  const restSeconds = exercise.restSeconds;

  const [currentSeries, setCurrentSeries] = useState(0); // 0-indexed
  const [seriesState, setSeriesState] = useState<SeriesState[]>(
    () => Array.from({ length: totalSeries }, () => "idle" as SeriesState)
  );
  const [remaining, setRemaining] = useState(totalSeconds);
  const [isResting, setIsResting] = useState(false);
  const [restRemaining, setRestRemaining] = useState(restSeconds);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => () => clearTimer(), [clearTimer]);

  // Reset remaining when switching series
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRemaining(totalSeconds);
  }, [currentSeries, totalSeconds]);

  const startSeries = () => {
    clearTimer();
    setSeriesState((prev) => {
      const next = [...prev];
      next[currentSeries] = "running";
      return next;
    });

    intervalRef.current = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearTimer();
          // Mark as done
          setSeriesState((s) => {
            const next = [...s];
            next[currentSeries] = "done";
            return next;
          });
          // Start rest if not last series
          setCurrentSeries((idx) => {
            if (idx < totalSeries - 1 && restSeconds > 0) {
              setIsResting(true);
              setRestRemaining(restSeconds);
            }
            return idx;
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const pauseSeries = () => {
    clearTimer();
    setSeriesState((prev) => {
      const next = [...prev];
      next[currentSeries] = "paused";
      return next;
    });
  };

  const skipSeries = () => {
    clearTimer();
    setSeriesState((prev) => {
      const next = [...prev];
      next[currentSeries] = "done";
      return next;
    });
    setRemaining(0);
    if (currentSeries < totalSeries - 1 && restSeconds > 0) {
      setIsResting(true);
      setRestRemaining(restSeconds);
    }
  };

  // Rest timer
  useEffect(() => {
    if (!isResting) return;

    const id = setInterval(() => {
      setRestRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          setIsResting(false);
          setCurrentSeries((idx) => Math.min(idx + 1, totalSeries - 1));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(id);
  }, [isResting, totalSeries]);

  const cancelRest = () => {
    setIsResting(false);
    setCurrentSeries((idx) => Math.min(idx + 1, totalSeries - 1));
  };

  const allDone = seriesState.every((s) => s === "done");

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
          const state = seriesState[i];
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
                  <TimerRing remaining={restRemaining} total={restSeconds} tone="seriesRest" label="corriendo" />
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
