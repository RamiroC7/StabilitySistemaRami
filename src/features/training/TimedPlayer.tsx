import { useState } from "react";
import { Pause, Play, SkipForward, Square, Timer, Volume2, VolumeX } from "lucide-react";
import ConfirmActionModal from "@/components/ConfirmActionModal";
import { cn } from "@/lib/utils";
import { useTrainingStore } from "@/features/training/store/trainingStore";
import type { TimedPlayerState } from "@/features/training/hooks/useTimedPlayer";
import type { Exercise } from "@/features/training/types";
import type { Phase } from "@/features/training/utils/timeline";
import { TIMER_BUTTON, TIMER_TONES } from "@/features/training/utils/timerTones";
import TimerRing from "@/features/training/components/TimerRing";

interface TimedPlayerProps {
  player: TimedPlayerState;
  exercises: Exercise[];
  series: number;
  startLabel: string;
  /** Cómo se llama cada repetición del bloque en esta pantalla. */
  roundName?: "Vuelta" | "Ronda";
}

/** Qué tiene que hacer el alumno ahora, en palabras de todos los días. */
function phaseInstruction(phase: Phase, isSoft: boolean): string {
  switch (phase.kind) {
    case "prep":
      return "Preparate";
    case "work":
      return isSoft ? "Dale fuerte" : "Hacé ahora";
    case "seriesRest":
      return "Descansá";
    case "rest":
      return isSoft ? "Seguí suave" : "Descansá";
  }
}

/** El reloj: etapa actual, cuánto falta, qué viene, y los botones. */
export default function TimedPlayer({ player, exercises, series, startLabel, roundName = "Vuelta" }: TimedPlayerProps) {
  const { status, phase, nextWork, remaining, interval } = player;
  const isMuted = useTrainingStore((s) => s.isTimerMuted);
  const setTimerMuted = useTrainingStore((s) => s.setTimerMuted);
  const [isStopping, setIsStopping] = useState(false);

  if (!phase) {
    return (
      <>
        <button
          type="button"
          onClick={player.start}
          className="w-full flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-base py-4 rounded-2xl shadow-lg active:scale-[0.98] transition-all min-h-[56px]"
        >
          <Play size={20} aria-hidden="true" />
          {startLabel}
        </button>
        <ConfirmActionModal
          isOpen={player.needsConfirm}
          onClose={player.cancelStart}
          onConfirm={player.confirmStart}
          title="Ya tenés otro reloj empezado"
          description="Si iniciás este, el otro vuelve al comienzo de la vuelta que estabas haciendo. Lo que terminaste queda marcado."
          confirmText="Iniciar este"
          variant="primary"
        />
      </>
    );
  }

  const exercise = exercises[phase.exercise];
  const isSoft = exercise.timing?.restKind === "suave";
  const hasMany = exercises.length > 1;
  const nextName = nextWork ? exercises[nextWork.exercise].name : null;
  const { title, hint } = describePhase();
  const tone = TIMER_TONES[phase.kind];
  const secondaryClass =
    "flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 min-h-[44px]";

  /** Nombre en grande y aclaración de abajo, según la etapa. */
  function describePhase(): { title: string; hint: string } {
    if (!phase) return { title: "", hint: "" };
    switch (phase.kind) {
      case "prep":
        return { title: exercise.name, hint: "Ponete en posición: ya empieza" };
      case "work":
        if (!hasMany) return { title: exercise.name, hint: "" };
        return { title: exercise.name, hint: nextName ? `Después: ${nextName}` : "¡Es el último!" };
      case "seriesRest":
        return {
          title: `Después viene: ${nextName ?? exercise.name}`,
          hint: `Tomá aire: ya arranca la ${roundName.toLowerCase()} ${phase.series + 1}`,
        };
      case "rest":
        if (isSoft && !hasMany) return { title: exercise.name, hint: "No pares, bajá el ritmo" };
        return { title: nextName ? `Después viene: ${nextName}` : "Ya terminás", hint: isSoft ? "No pares, bajá el ritmo" : "" };
    }
  }

  return (
    <section
      data-testid="timed-player"
      data-phase={phase.kind}
      aria-label="Reloj"
      className={cn("rounded-2xl border shadow-sm overflow-hidden", tone.card)}
    >
      <div className={cn("flex items-center gap-2 px-4 py-3 text-xs font-bold uppercase tracking-wide", tone.strip)}>
        <Timer size={16} aria-hidden="true" />
        <span className="flex-1">
          {phase.kind === "seriesRest"
            ? `Terminaste la ${roundName.toLowerCase()} ${phase.series} de ${series}`
            : `${roundName} ${phase.series + 1} de ${series}`}
        </span>
        {phase.kind === "work" && interval.total > 1 && (
          <span>
            {hasMany ? "Ejercicio" : "Vez"} {hasMany ? phase.exercise + 1 : interval.current} de{" "}
            {hasMany ? exercises.length : interval.total}
          </span>
        )}
      </div>

      <div className="px-4 pt-4 pb-2 text-center">
        <p
          data-testid="phase"
          aria-live="polite"
          className={cn("inline-block rounded-full px-5 py-1.5 text-xl font-black leading-tight", tone.badge)}
        >
          {phaseInstruction(phase, isSoft)}
        </p>
        <p className="text-xl font-bold leading-snug text-slate-900 dark:text-white mt-2 mb-3">{title}</p>

        {/* Con cada etapa el aro arranca lleno, sin animar la vuelta atrás. */}
        <TimerRing
          key={`${phase.series}-${phase.kind}-${phase.exercise}-${interval.current}`}
          remaining={remaining}
          total={phase.seconds}
          tone={phase.kind}
          label={status === "paused" ? "en pausa" : "corriendo"}
        />
        <p className="text-sm font-medium text-slate-600 dark:text-slate-300 min-h-[20px] mt-3">
          {status === "paused" ? "Tocá Reanudar para seguir." : hint}
        </p>

        <div className="flex gap-2 max-w-xs mx-auto mt-3">
          {status === "running" ? (
            <button type="button" onClick={player.pause} className={cn("flex-1", TIMER_BUTTON.neutral)}>
              <Pause size={18} aria-hidden="true" />
              Pausar
            </button>
          ) : (
            <button type="button" onClick={player.resume} className={cn("flex-1", TIMER_BUTTON.primary)}>
              <Play size={18} aria-hidden="true" />
              Reanudar
            </button>
          )}
          <button type="button" onClick={player.skip} className={cn("px-4", TIMER_BUTTON.neutral)}>
            <SkipForward size={16} aria-hidden="true" />
            Saltar
          </button>
        </div>
        <div className="grid grid-cols-2 max-w-xs mx-auto mt-1">
          <button
            type="button"
            onClick={() => setTimerMuted(!isMuted)}
            aria-label={isMuted ? "Activar sonido" : "Silenciar"}
            className={secondaryClass}
          >
            {isMuted ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
            {isMuted ? "Sin sonido" : "Con sonido"}
          </button>
          <button type="button" onClick={() => setIsStopping(true)} className={secondaryClass}>
            <Square size={14} aria-hidden="true" />
            Terminar
          </button>
        </div>
      </div>

      <ConfirmActionModal
        isOpen={isStopping}
        onClose={() => setIsStopping(false)}
        onConfirm={() => {
          setIsStopping(false);
          player.stop();
        }}
        title="¿Terminar antes?"
        description="Las vueltas que ya hiciste quedan marcadas. La que estás haciendo vuelve a empezar."
        confirmText="Sí, terminar"
      />
    </section>
  );
}
