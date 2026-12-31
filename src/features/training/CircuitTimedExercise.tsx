import { useMemo } from "react";
import type { Exercise } from "@/features/training/types";
import { useTimedPlayer } from "@/features/training/hooks/useTimedPlayer";
import TimedPlayer from "@/features/training/TimedPlayer";

interface CircuitTimedExerciseProps {
  exercise: Exercise;
  /** Ronda que toca, desde 0. */
  round: number;
  totalRounds: number;
  /** Marca la serie y sigue el recorrido del circuito. */
  onFinish: () => void;
}

/** Reloj de un ejercicio por tiempo dentro de un circuito por repeticiones: una serie por ronda. */
export default function CircuitTimedExercise({ exercise, round, totalRounds, onFinish }: CircuitTimedExerciseProps) {
  const exercises = useMemo(() => [exercise], [exercise]);
  const player = useTimedPlayer({
    exercises,
    series: totalRounds,
    restBetweenSeries: 0,
    from: round,
    to: round + 1,
    onFinish,
  });
  return <TimedPlayer player={player} exercises={exercises} series={totalRounds} startLabel="Iniciar" roundName="Ronda" />;
}
