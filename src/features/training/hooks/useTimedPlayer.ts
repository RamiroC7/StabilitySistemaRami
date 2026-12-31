import { useEffect, useEffectEvent, useMemo, useState } from "react";
import { useTrainingStore } from "@/features/training/store/trainingStore";
import type { Exercise } from "@/features/training/types";
import { keepScreenOn } from "@/features/training/utils/screenWakeLock";
import {
  cueBetween,
  elapsedAt,
  pauseRun,
  resumeRun,
  skipPhase,
  startRun,
  type TimedRun,
} from "@/features/training/utils/timedClock";
import { buildTimeline, completedSeries, locatePhase, type Phase } from "@/features/training/utils/timeline";
import { enableSound, playCue } from "@/features/training/utils/timerSounds";

const TICK_MS = 250;
/** La sesión de entrenamiento vence por inactividad: el reloj cuenta como actividad. */
const ACTIVITY_MS = 60_000;
/** Con menos que esto no se pierde nada al empezar otro reloj. */
const MIN_PROGRESS_MS = 10_000;

interface UseTimedPlayerOptions {
  /** Lista estable (memoizada): con ella se arma la línea de tiempo. */
  exercises: Exercise[];
  series: number;
  restBetweenSeries: number;
  /** Serie con la que se empieza, y la última a hacer (no incluida). */
  from: number;
  to: number;
  onSeriesDone?: (series: number) => void;
  onFinish: () => void;
}

export interface TimedPlayerState {
  status: "idle" | "running" | "paused";
  phase: Phase | null;
  /** Próximo trabajo después de la etapa actual. */
  nextWork: Phase | null;
  remaining: number;
  /** Qué trabajo de la serie es, desde 1, y cuántos tiene. */
  interval: { current: number; total: number };
  /** Hay otro reloj empezado: hace falta confirmar para reemplazarlo. */
  needsConfirm: boolean;
  start: () => void;
  confirmStart: () => void;
  cancelStart: () => void;
  pause: () => void;
  resume: () => void;
  skip: () => void;
  stop: () => void;
}

/** Reloj de un bloque por tiempo: avanza solo, avisa, y marca las series. */
export function useTimedPlayer({
  exercises,
  series,
  restBetweenSeries,
  from,
  to,
  onSeriesDone,
  onFinish,
}: UseTimedPlayerOptions): TimedPlayerState {
  const timedRun = useTrainingStore((s) => s.timedRun);
  const setTimedRun = useTrainingStore((s) => s.setTimedRun);
  const [now, setNow] = useState(() => Date.now());
  const [needsConfirm, setNeedsConfirm] = useState(false);

  const block = useMemo(
    () => JSON.stringify([exercises.map((ex) => [ex.id, ex.timing ?? ex.cardioDurationMin]), series, restBetweenSeries, to]),
    [exercises, series, restBetweenSeries, to],
  );
  const run = timedRun?.block === block ? timedRun : null;
  const firstSeries = run?.from ?? from;
  const phases = useMemo(
    () => buildTimeline(exercises, series, restBetweenSeries, { from: firstSeries, to }),
    [exercises, series, restBetweenSeries, firstSeries, to],
  );

  /** Marca las series terminadas y, si ya no queda nada, cierra el reloj. */
  const settle = (current: TimedRun, elapsed: number): boolean => {
    completedSeries(phases, elapsed).forEach((done) => onSeriesDone?.(done));
    if (locatePhase(phases, elapsed)) return false;
    if (useTrainingStore.getState().timedRun?.block === current.block) setTimedRun(null);
    onFinish();
    return true;
  };
  const onTick = useEffectEvent(settle);

  // Sigue la hora real mientras corre. La pantalla se redibuja solo al cambiar el segundo.
  useEffect(() => {
    if (!run || run.runningSince === null) return;
    let last = elapsedAt(run, Date.now());
    let shown = "";
    let lastActivity = Date.now();

    const tick = (): void => {
      if (document.visibilityState === "hidden") return;
      const time = Date.now();
      const elapsed = elapsedAt(run, time);
      const cue = cueBetween(phases, last, elapsed);
      last = elapsed;
      if (cue) playCue(cue, useTrainingStore.getState().isTimerMuted);
      if (onTick(run, elapsed)) {
        clearInterval(interval);
        return;
      }
      const position = locatePhase(phases, elapsed);
      const key = `${position?.index}:${position?.remaining}`;
      if (key !== shown) {
        shown = key;
        setNow(time);
      }
      if (time - lastActivity >= ACTIVITY_MS) {
        lastActivity = time;
        useTrainingStore.getState().updateActivity();
      }
    };

    const interval = setInterval(tick, TICK_MS);
    document.addEventListener("visibilitychange", tick);
    // Después de recargar, el navegador vuelve a pedir un toque para sonar.
    document.addEventListener("pointerdown", enableSound, { passive: true });
    const allowScreenOff = keepScreenOn();
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
      document.removeEventListener("pointerdown", enableSound);
      allowScreenOff();
    };
  }, [run, phases]);

  // Al ir a otra pantalla de la app el reloj queda en pausa.
  useEffect(
    () => () => {
      const current = useTrainingStore.getState().timedRun;
      if (current?.block === block && current.runningSince !== null) setTimedRun(pauseRun(current, Date.now()));
    },
    [block, setTimedRun],
  );

  const update = (next: TimedRun | null): void => {
    setNow(Date.now());
    setTimedRun(next);
  };

  const confirmStart = (): void => {
    enableSound();
    setNeedsConfirm(false);
    useTrainingStore.getState().stopRestTimer();
    update(startRun(block, from, Date.now()));
  };

  const start = (): void => {
    const hasOther = timedRun && timedRun.block !== block && elapsedAt(timedRun, Date.now()) > MIN_PROGRESS_MS;
    if (hasOther) setNeedsConfirm(true);
    else confirmStart();
  };

  const skip = (): void => {
    if (!run) return;
    const next = skipPhase(run, phases, Date.now());
    if (!settle(next, next.elapsedMs)) update(next);
  };

  const position = run ? locatePhase(phases, elapsedAt(run, now)) : null;
  const phase = position ? phases[position.index] : null;
  const seriesWorks = phase ? phases.filter((p) => p.kind === "work" && p.series === phase.series) : [];
  const worksSoFar = position
    ? phases.slice(0, position.index + 1).filter((p) => p.kind === "work" && p.series === phase?.series).length
    : 0;

  let status: TimedPlayerState["status"] = "idle";
  if (run) status = run.runningSince === null ? "paused" : "running";

  return {
    status,
    phase,
    nextWork: position ? (phases.slice(position.index + 1).find((p) => p.kind === "work") ?? null) : null,
    remaining: position?.remaining ?? 0,
    interval: { current: Math.max(worksSoFar, 1), total: seriesWorks.length },
    needsConfirm,
    start,
    confirmStart,
    cancelStart: () => setNeedsConfirm(false),
    pause: () => run && update(pauseRun(run, Date.now())),
    resume: () => {
      enableSound();
      if (run) update(resumeRun(run, Date.now()));
    },
    skip,
    stop: () => update(null),
  };
}
