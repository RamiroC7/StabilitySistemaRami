import { useState } from "react";
import { Pause, Play, SkipForward, Square, Volume2, VolumeX } from "lucide-react";
import ConfirmActionModal from "@/components/ConfirmActionModal";
import { cn } from "@/lib/utils";
import { useTrainingStore } from "@/features/training/store/trainingStore";
import type { TimedPlayerState } from "@/features/training/hooks/useTimedPlayer";
import type { Exercise } from "@/features/training/types";
import type { Phase, PhaseKind } from "@/features/training/utils/timeline";

interface TimedPlayerProps {
  player: TimedPlayerState;
  exercises: Exercise[];
  series: number;
  startLabel: string;
}

const PHASE_CLASS: Record<PhaseKind, string> = {
  prep: "bg-slate-600 text-white",
  work: "bg-emerald-700 text-white",
  rest: "bg-amber-400 text-amber-950",
  seriesRest: "bg-blue-700 text-white",
};

function phaseName(phase: Phase, exercise: Exercise | undefined): string {
  switch (phase.kind) {
    case "prep":
      return "Preparate";
    case "work":
      return "Trabajo";
    case "seriesRest":
      return "Descanso entre series";
    case "rest":
      return exercise?.timing?.restKind === "suave" ? "Suave" : "Pausa";
  }
}

function clockText(seconds: number): string {
  return seconds < 60 ? String(seconds) : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** El reloj: etapa actual, cuánto falta, qué viene, y los botones. */
export default function TimedPlayer({ player, exercises, series, startLabel }: TimedPlayerProps) {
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
          description="Si iniciás este, el otro vuelve al comienzo de la serie que estabas haciendo. Las series terminadas quedan marcadas."
          confirmText="Iniciar este"
          variant="primary"
        />
      </>
    );
  }

  const exercise = exercises[phase.exercise];
  const isWorking = phase.kind === "work";
  const nextName = nextWork ? exercises[nextWork.exercise].name : null;
  const progress = 100 * (1 - remaining / phase.seconds);
  const controlClass =
    "flex flex-col items-center justify-center gap-1 rounded-xl bg-black/15 hover:bg-black/25 text-[11px] font-semibold min-h-[52px] active:scale-95 transition-all";

  return (
    <section
      data-testid="timed-player"
      data-phase={phase.kind}
      aria-label="Reloj"
      className={cn("rounded-3xl p-5 shadow-lg transition-colors", PHASE_CLASS[phase.kind])}
    >
      <div className="flex items-center justify-between text-sm font-semibold">
        <span>
          Serie {phase.series + 1} de {series}
        </span>
        {phase.kind !== "seriesRest" && interval.total > 1 && (
          <span>
            {interval.current} de {interval.total}
          </span>
        )}
      </div>

      <p data-testid="phase" aria-live="polite" className="mt-3 text-center text-lg font-bold uppercase tracking-wide">
        {phaseName(phase, exercise)}
      </p>
      <p data-testid="remaining" className="text-center text-8xl font-black tabular-nums leading-none my-2">
        {clockText(remaining)}
      </p>
      <p className="text-center text-xl font-bold leading-tight">
        {phase.kind === "rest" || phase.kind === "seriesRest" ? `Viene: ${nextName ?? "final"}` : exercise.name}
      </p>
      <p className="text-center text-sm font-medium min-h-[20px] mt-1">
        {isWorking && exercises.length > 1 && (nextName ? `Sigue: ${nextName}` : "Es el último")}
        {status === "paused" && !isWorking && "En pausa"}
      </p>

      <div className="h-2 rounded-full bg-black/20 overflow-hidden mt-3" aria-hidden="true">
        <div className="h-full bg-current rounded-full" style={{ width: `${progress}%` }} />
      </div>

      <div className="grid grid-cols-4 gap-2 mt-4">
        {status === "running" ? (
          <button type="button" onClick={player.pause} className={controlClass}>
            <Pause size={20} aria-hidden="true" />
            Pausar
          </button>
        ) : (
          <button type="button" onClick={player.resume} className={controlClass}>
            <Play size={20} aria-hidden="true" />
            Reanudar
          </button>
        )}
        <button type="button" onClick={player.skip} className={controlClass}>
          <SkipForward size={20} aria-hidden="true" />
          Saltar
        </button>
        <button
          type="button"
          onClick={() => setTimerMuted(!isMuted)}
          aria-label={isMuted ? "Activar sonido" : "Silenciar"}
          className={controlClass}
        >
          {isMuted ? <VolumeX size={20} aria-hidden="true" /> : <Volume2 size={20} aria-hidden="true" />}
          {isMuted ? "Sin sonido" : "Sonido"}
        </button>
        <button type="button" onClick={() => setIsStopping(true)} className={controlClass}>
          <Square size={20} aria-hidden="true" />
          Terminar
        </button>
      </div>

      <ConfirmActionModal
        isOpen={isStopping}
        onClose={() => setIsStopping(false)}
        onConfirm={() => {
          setIsStopping(false);
          player.stop();
        }}
        title="¿Terminar antes?"
        description="Las series que ya hiciste quedan marcadas. La que estás haciendo vuelve a empezar."
        confirmText="Sí, terminar"
      />
    </section>
  );
}
