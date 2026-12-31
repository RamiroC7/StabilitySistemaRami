import { SkipForward } from "lucide-react";
import { cn } from "@/lib/utils";
import TimerRing from "@/features/training/components/TimerRing";
import { TIMER_BUTTON, TIMER_TONES } from "@/features/training/utils/timerTones";

interface RestTimerProps {
  remaining: number;
  total: number;
  onCancel: () => void;
}

/** Descanso en curso. La cuenta la lleva `useRestTimer`. */
export default function RestTimer({ remaining, total, onCancel }: RestTimerProps) {
  const tone = TIMER_TONES.rest;
  return (
    <div data-testid="rest-timer" className={cn("flex items-center justify-center gap-5 rounded-2xl border p-4", tone.card)}>
      <TimerRing remaining={remaining} total={total} tone="rest" isCompact />
      <div className="flex flex-col items-center gap-3">
        <p className={cn("rounded-full px-5 py-1.5 text-lg font-black leading-tight", tone.badge)}>Descansá</p>
        <button type="button" onClick={onCancel} className={cn("px-4", TIMER_BUTTON.neutral)}>
          <SkipForward size={16} aria-hidden="true" />
          Saltar descanso
        </button>
      </div>
    </div>
  );
}
