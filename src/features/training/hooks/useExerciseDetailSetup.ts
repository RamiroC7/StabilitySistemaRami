import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTrainingStore } from "@/features/training/store/trainingStore";
import type { Exercise } from "@/features/training/types";

interface UseExerciseDetailSetupResult {
  paramIndex: number;
  totalExercises: number;
  exercise: Exercise | undefined;
}

/**
 * Handles all side-effect coordination for the ExerciseDetail screen:
 *
 * 1. Syncs the URL param (`exerciseNum`) into Zustand's `currentExerciseIndex`,
 *    or leaves if there is no such exercise.
 * 2. Redirects to the completion screen when `isWorkoutComplete` becomes true.
 * 3. Prevents iOS overscroll bounce on non-scrollable areas.
 * 4. Calls `updateActivity()` on mount to keep the 1-hour workout session alive.
 */
export function useExerciseDetailSetup(): UseExerciseDetailSetupResult {
  const navigate = useNavigate();
  const { dayId, exerciseNum } = useParams<{ dayId: string; exerciseNum: string }>();

  const {
    currentDay,
    goToExercise,
    isWorkoutComplete,
    updateActivity,
  } = useTrainingStore();

  const paramIndex = exerciseNum ? parseInt(exerciseNum, 10) - 1 : 0;
  const totalExercises = currentDay?.exercises.length ?? 0;
  const exercise = currentDay?.exercises[paramIndex];

  // 1. La URL manda: "Continuar rutina" vuelve a este ejercicio. Si no existe, no hay nada que mostrar.
  const hasExercise = !!exercise;
  useEffect(() => {
    if (hasExercise) goToExercise(paramIndex);
    else navigate(totalExercises > 0 ? `/entrenamiento/dia/${dayId}` : "/entrenamiento", { replace: true });
  }, [hasExercise, paramIndex, totalExercises, dayId, goToExercise, navigate]);

  // 2. Redirect when workout completes
  useEffect(() => {
    if (isWorkoutComplete) {
      navigate("/entrenamiento/completado", { replace: true });
    }
  }, [isWorkoutComplete, navigate]);

  // 3. Prevent iOS overscroll bounce on non-scrollable areas
  useEffect(() => {
    const handleTouchMove = (e: TouchEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest(".overflow-y-auto")) {
        if (e.cancelable) e.preventDefault();
      }
    };
    document.addEventListener("touchmove", handleTouchMove, { passive: false });
    return () => {
      document.removeEventListener("touchmove", handleTouchMove);
    };
  }, []);

  // 4. Keep workout session alive
  useEffect(() => {
    updateActivity();
  }, [updateActivity]);

  return { paramIndex, totalExercises, exercise };
}
