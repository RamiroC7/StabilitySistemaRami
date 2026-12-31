import { cn } from "@/lib/utils";
import type { PhaseKind } from "@/features/training/utils/timeline";
import { TIMER_TONES } from "@/features/training/utils/timerTones";

interface TimerRingProps {
  remaining: number;
  total: number;
  tone: PhaseKind;
  /** Estado, debajo de los números: "corriendo", "en pausa"… */
  label?: string;
  isCompact?: boolean;
}

const RADIUS = 62;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Aro con el tiempo que falta. Es el mismo en todos los relojes del alumno. */
export default function TimerRing({ remaining, total, tone, label, isCompact = false }: TimerRingProps) {
  const left = total > 0 ? remaining / total : 0;
  const minutes = String(Math.floor(remaining / 60)).padStart(2, "0");
  const seconds = String(remaining % 60).padStart(2, "0");

  return (
    <div data-testid="timer-ring" data-tone={tone} className={cn("relative shrink-0", isCompact ? "w-28 h-28" : "w-52 h-52 max-w-full mx-auto")}>
      <svg className="w-full h-full -rotate-90" viewBox="0 0 140 140" aria-hidden="true">
        <circle cx="70" cy="70" r={RADIUS} fill="none" strokeWidth="9" className="stroke-slate-200 dark:stroke-slate-800" />
        <circle
          cx="70"
          cy="70"
          r={RADIUS}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - left)}
          className={cn("transition-[stroke-dashoffset] duration-1000 ease-linear", TIMER_TONES[tone].ring)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
        <span data-testid="remaining" className={cn("font-bold tabular-nums tracking-tight text-slate-900 dark:text-white", isCompact ? "text-2xl" : "text-5xl")}>
          {minutes}:{seconds}
        </span>
        {label && (
          <span className={cn("text-xs font-semibold uppercase tracking-widest", TIMER_TONES[tone].label)}>{label}</span>
        )}
      </div>
    </div>
  );
}
