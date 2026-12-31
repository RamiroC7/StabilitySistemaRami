import { useEffect, useState } from "react";
import { useTrainingStore } from "@/features/training/store/trainingStore";
import { playCue } from "@/features/training/utils/timerSounds";

interface UseRestTimerOptions {
  restTargetEndTime: number | null;
  stopRestTimer: () => void;
}

interface UseRestTimerResult {
  localRestSecondsLeft: number | null;
  isTimerRunning: boolean;
}

/**
 * Manages the client-side countdown for a rest timer.
 *
 * The source of truth for "when does the rest end" lives in Zustand as a
 * timestamp (`restTargetEndTime`). This hook derives a local `secondsLeft`
 * value from that timestamp via a 1-second interval, so it survives app
 * backgrounding and re-opening.
 *
 * When the timer reaches zero it plays the shared cue and calls `stopRestTimer()`.
 */
export function useRestTimer({
  restTargetEndTime,
  stopRestTimer,
}: UseRestTimerOptions): UseRestTimerResult {
  const [localRestSecondsLeft, setLocalRestSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    if (restTargetEndTime === null) {
      queueMicrotask(() => setLocalRestSecondsLeft(null));
      return;
    }

    const calculateRemaining = () =>
      Math.max(0, Math.floor((restTargetEndTime - Date.now()) / 1000));

    const fireAlert = () => playCue("change", useTrainingStore.getState().isTimerMuted);

    const initialRemaining = calculateRemaining();
    if (initialRemaining <= 0) {
      fireAlert();
      stopRestTimer();
      queueMicrotask(() => setLocalRestSecondsLeft(null));
      return;
    }

    queueMicrotask(() => setLocalRestSecondsLeft(initialRemaining));

    const intervalId = setInterval(() => {
      const remaining = calculateRemaining();
      if (remaining <= 0) {
        clearInterval(intervalId);
        fireAlert();
        stopRestTimer();
        setLocalRestSecondsLeft(null);
      } else {
        setLocalRestSecondsLeft(remaining);
      }
    }, 1000);

    return () => clearInterval(intervalId);
  }, [restTargetEndTime, stopRestTimer]);

  return {
    localRestSecondsLeft,
    isTimerRunning: localRestSecondsLeft !== null,
  };
}
