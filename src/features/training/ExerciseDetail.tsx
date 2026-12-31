import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { useTrainingStore } from "@/features/training/store/trainingStore";
import { useRestTimer } from "@/features/training/hooks/useRestTimer";
import { useExerciseDetailSetup } from "@/features/training/hooks/useExerciseDetailSetup";
import {
  getCircuitBounds,
  getCircuitRoundState,
  getTimedBlock,
  isBetweenExercisesInCircuit,
  buildSeriesKey,
} from "@/features/training/utils/circuitUtils";
import { nextInCircuit } from "@/features/training/utils/workoutProgress";
import { enableSound } from "@/features/training/utils/timerSounds";
import RestTimer from "@/features/training/components/RestTimer";
import ExerciseDetailCircuit from "@/features/training/ExerciseDetailCircuit";
import ExerciseDetailTimed from "@/features/training/ExerciseDetailTimed";
import ExerciseDetailSingle from "@/features/training/ExerciseDetailSingle";

// ─── Orchestrator ─────────────────────────────────────────────────────────────

/**
 * ExerciseDetail — thin orchestrator.
 *
 * Responsibilities:
 *  1. Runs setup hooks (URL sync, redirect, activity ping, iOS bounce).
 *  2. Runs the rest-timer hook.
 *  3. Derives circuit state using pure functions from circuitUtils.
 *  4. Builds event handlers that call the Zustand store.
 *  5. Delegates all rendering to <ExerciseDetailTimed>, <ExerciseDetailCircuit> or <ExerciseDetailSingle>.
 */
export default function ExerciseDetail() {
  const navigate = useNavigate();
  const { dayId } = useParams<{ dayId: string }>();

  // ── Setup (side-effects + derived params) ───────────────────────────────
  const { paramIndex, totalExercises, exercise } = useExerciseDetailSetup();

  // ── Store ────────────────────────────────────────────────────────────────
  const {
    currentDay,
    seriesLog,
    activeRestSetIndex,
    activeRestExerciseId,
    restTargetEndTime,
    restSecondsTotal,
    markSetDone,
    startRestTimer,
    stopRestTimer,
    completeWorkout,
  } = useTrainingStore();

  // ── Rest timer ────────────────────────────────────────────────────────────
  const { localRestSecondsLeft, isTimerRunning } = useRestTimer({
    restTargetEndTime,
    stopRestTimer,
  });

  // Sin ejercicio, useExerciseDetailSetup vuelve a la lista o al inicio.
  if (!exercise || !currentDay) return null;

  const timedBlock = getTimedBlock(currentDay.exercises, paramIndex);
  const circuit = timedBlock ? null : getCircuitBounds(currentDay.exercises, paramIndex);
  const blockStart = timedBlock?.startIndex ?? circuit?.circuitStartIndex ?? paramIndex;
  const blockEnd = timedBlock?.endIndex ?? circuit?.circuitEndIndex ?? paramIndex;

  /** Va a un ejercicio del día; más allá del último, termina el entrenamiento. */
  const goTo = (index: number) => {
    if (index < 0) return;
    if (index >= totalExercises) {
      stopRestTimer();
      completeWorkout();
      return;
    }
    navigate(`/entrenamiento/dia/${dayId}/ejercicio/${index + 1}`, { replace: true });
  };

  /** Marca la serie del ejercicio en pantalla y arranca su descanso. */
  const completeSet = (setIndex: number) => {
    enableSound();
    markSetDone(buildSeriesKey(exercise.id, setIndex));
    if (exercise.restSeconds > 0) startRestTimer(exercise.restSeconds, setIndex, String(exercise.id));
    else stopRestTimer();
  };

  // Un descanso que empezó en el bloque anterior sigue arriba del que toca ahora.
  const isRestFromHere = currentDay.exercises
    .slice(blockStart, blockEnd + 1)
    .some((ex) => String(ex.id) === activeRestExerciseId);
  const hasRest = isTimerRunning && localRestSecondsLeft !== null && restSecondsTotal !== null;
  const carriedRest = hasRest && !isRestFromHere && (
    <RestTimer remaining={localRestSecondsLeft} total={restSecondsTotal} onCancel={stopRestTimer} />
  );

  if (timedBlock) {
    return (
      <ExerciseDetailTimed
        key={blockStart}
        dayNumber={currentDay.id}
        dayExercises={currentDay.exercises}
        startIndex={blockStart}
        endIndex={blockEnd}
        carriedRest={carriedRest}
        onGoTo={goTo}
      />
    );
  }

  if (circuit) {
    const { circuitExercises } = circuit;
    const { totalRounds, activeRoundIndex, activeRound } = getCircuitRoundState(circuitExercises, exercise, seriesLog);

    const handleCompleteCircuitSet = () => {
      completeSet(activeRoundIndex);
      const next = nextInCircuit(circuitExercises, useTrainingStore.getState().seriesLog);
      if (next !== null) {
        goTo(blockStart + next);
        return;
      }
      toast.success("¡Circuito completado!");
      goTo(blockEnd + 1);
    };

    return (
      <ExerciseDetailCircuit
        key={blockStart}
        exercise={exercise}
        circuitExercises={circuitExercises}
        circuitStartIndex={blockStart}
        activeRound={activeRound}
        totalRounds={totalRounds}
        activeRoundIndex={activeRoundIndex}
        isBetweenExercises={isBetweenExercisesInCircuit(circuitExercises, activeRoundIndex, seriesLog)}
        paramIndex={paramIndex}
        totalExercises={totalExercises}
        isTimerRunning={isTimerRunning && isRestFromHere}
        localRestSecondsLeft={localRestSecondsLeft}
        restSecondsTotal={restSecondsTotal}
        carriedRest={carriedRest}
        seriesLog={seriesLog}
        onCompleteSet={handleCompleteCircuitSet}
        onNext={() => goTo(paramIndex + 1)}
        onPrev={() => goTo(paramIndex - 1)}
        onCancelRest={stopRestTimer}
      />
    );
  }

  const handleCompleteSet = (setIndex: number) => {
    completeSet(setIndex);
    if (setIndex === exercise.sets.length - 1) goTo(paramIndex + 1);
  };

  return (
    <ExerciseDetailSingle
      key={exercise.id}
      dayNumber={currentDay.id}
      exercise={exercise}
      paramIndex={paramIndex}
      totalExercises={totalExercises}
      isTimerRunning={isTimerRunning && isRestFromHere}
      localRestSecondsLeft={localRestSecondsLeft}
      restSecondsTotal={restSecondsTotal}
      activeRestSetIndex={activeRestSetIndex}
      carriedRest={carriedRest}
      seriesLog={seriesLog}
      onNext={() => goTo(paramIndex + 1)}
      onPrev={() => goTo(paramIndex - 1)}
      onCompleteSet={handleCompleteSet}
      onCancelRest={stopRestTimer}
    />
  );
}
