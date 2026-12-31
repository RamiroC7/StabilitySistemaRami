import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useTrainingStore } from "@/features/training/store/trainingStore";
import { useWorkoutCompletions } from "@/hooks/useWorkoutCompletions";
import { pendingSetsCount } from "@/features/training/utils/workoutProgress";
import { buildExerciseLogs } from "@/features/training/utils/weightLog";
import { cn } from "@/lib/utils";
import { Loader2, Save, Timer } from "lucide-react";

const RPE_LABELS: Record<number, string> = {
  1: "Muy fácil",
  2: "Fácil",
  3: "Moderado",
  4: "Un poco duro",
  5: "Duro",
  6: "Duro",
  7: "Muy duro",
  8: "Muy duro",
  9: "Extremo",
  10: "Máximo",
};

const rpeColor = (rpe: number | null, value: number) => {
  if (rpe !== value)
    return "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300";
  if (value <= 3)
    return "bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-300 dark:shadow-emerald-900";
  if (value <= 6)
    return "bg-amber-500 border-amber-500 text-white shadow-lg shadow-amber-300 dark:shadow-amber-900";
  return "bg-red-500 border-red-500 text-white shadow-lg shadow-red-300 dark:shadow-red-900";
};

export default function WorkoutComplete() {
  const navigate = useNavigate();
  const {
    currentDay,
    seriesLog,
    rpe,
    mood,
    initialMood,
    moodComment,
    setRpe,
    setMood,
    setMoodComment,
    resetTraining,
    assignmentId,
    currentDayNumber,
    updateActivity,
  } = useTrainingStore();
  const { saveCompletion, completions } = useWorkoutCompletions();
  const [isSaving, setIsSaving] = useState(false);

  // Update activity on mount
  useEffect(() => {
    updateActivity();
  }, [updateActivity]);

  const pendingDayId = useTrainingStore((s) => s.pendingDayId);
  const reopenWorkout = useTrainingStore((s) => s.reopenWorkout);
  const pendingSets = currentDay ? pendingSetsCount(currentDay.exercises, seriesLog) : 0;
  const handleGoBack = () => {
    reopenWorkout();
    navigate(`/entrenamiento/dia/${pendingDayId}`, { replace: true });
  };

  const doneSets = Object.values(seriesLog).filter((s) => s.done).length;

  // Calculate elapsed duration for display
  const workoutStartedAt = useTrainingStore((s) => s.workoutStartedAt);
  const [now] = useState(() => Date.now());
  const elapsedMinutes = useMemo(() => {
    if (!workoutStartedAt) return null;
    return Math.round((now - workoutStartedAt) / 60000);
  }, [workoutStartedAt, now]);

  // Calculate this week's completions
  const getThisWeekCompletions = () => {
    const now = new Date();
    // Get Monday of current week
    const startOfWeek = new Date(now);
    const dayOfWeek = now.getDay(); // 0 = Sunday, 1 = Monday, ...
    const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek; // If Sunday, go back 6 days
    startOfWeek.setDate(now.getDate() + diff);
    startOfWeek.setHours(0, 0, 0, 0);

    // Get Sunday end
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    // Filter completions in this week
    return completions.filter((c) => {
      const completedDate = new Date(c.completedAt);
      return completedDate >= startOfWeek && completedDate <= endOfWeek;
    });
  };

  const thisWeekCompletions = getThisWeekCompletions();

  // Map completions to days of week (0 = Monday, 6 = Sunday)
  const completedDaysOfWeek = new Set(
    thisWeekCompletions.map((c) => {
      const date = new Date(c.completedAt);
      const day = date.getDay(); // 0 = Sunday, 1 = Monday, ...
      return day === 0 ? 6 : day - 1; // Convert to Monday-first: 0 = Mon, 6 = Sun
    }),
  );

  const today = new Date();
  const todayDayOfWeek = today.getDay() === 0 ? 6 : today.getDay() - 1; // 0 = Mon, 6 = Sun

  const handleGoHome = async () => {
    if (!rpe || !mood) {
      toast.error("Contanos qué tan difícil fue y cómo te sentiste (*)");
      return;
    }

    if (assignmentId) {
      setIsSaving(true);

      // Calculate workout duration
      const workoutStartedAt = useTrainingStore.getState().workoutStartedAt;
      const durationMinutes = workoutStartedAt
        ? Math.round((Date.now() - workoutStartedAt) / 60000)
        : null;

      // Los pesos van JUNTO con la completion (misma cola offline si hace falta)
      // para que nunca quede una fila sincronizada sin la otra.
      const exerciseLogs = currentDay ? buildExerciseLogs(currentDay, currentDayNumber, seriesLog) : [];

      const result = await saveCompletion({
        assignmentId,
        dayNumber: currentDayNumber,
        rpe,
        initialMood: initialMood ?? null,
        mood: mood ?? null,
        moodComment: moodComment || null,
        totalSetsDone: doneSets,
        seriesLog,
        durationMinutes,
        exerciseLogs,
      });

      if (result.success && result.queued) {
        // Sin señal: se guardó localmente y va a sincronizar solo cuando
        // vuelva la conexión. Nunca mostrar esto como un error — el
        // entrenamiento SÍ quedó guardado.
        toast.success("Guardado 📶 se sincroniza cuando vuelva la conexión", {
          duration: 5000,
        });
        resetTraining();
        navigate("/entrenamiento", { replace: true });
      } else if (result.success) {
        toast.success("¡Entrenamiento guardado! 💪");
        resetTraining();
        navigate("/entrenamiento", { replace: true });
      } else {
        console.error("Error al guardar:", result.error);
        toast.error("No se pudo guardar. Intentá de nuevo.");
      }
      setIsSaving(false);
    } else {
      resetTraining();
      navigate("/entrenamiento", { replace: true });
    }
  };

  // Congratulations message based on RPE
  const getMessage = () => {
    if (!rpe) return "¡Excelente esfuerzo hoy! Seguí así. 🎉";
    if (rpe <= 4)
      return "Entrenamiento fluido. Probá aumentar la carga la próxima vez. 🚀";
    if (rpe <= 7)
      return "¡Gran trabajo! Ese es el esfuerzo que construye músculo. 💪";
    return "¡Bestia! Diste todo hoy. Descansá bien esta noche. 🔥";
  };

  return (
    <div className="flex flex-col bg-[#f7f9fc] dark:bg-slate-950 px-4 pt-16 pb-6 items-center max-w-lg mx-auto w-full">
      {/* ── Logo Icon ──────────────────────────────────────────── */}
      <div className="mt-8 mb-6 relative group">
        <div className="w-20 h-20 rounded-2xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center relative z-10 transition-transform duration-500 group-hover:scale-105">
          <img
            src="/logo-nuevo-sinfondo.svg"
            width={209}
            height={213}
            alt="Logo"
            className="w-16 h-auto object-contain"
          />
        </div>
        {/* Glow effect */}
        <div className="absolute inset-0 bg-primary/20 rounded-3xl blur-2xl opacity-40 group-hover:opacity-60 transition-opacity" />
      </div>

      {/* ── Title ────────────────────────────────────────────────── */}
      <h1 className="text-2xl font-bold text-center text-slate-900 dark:text-white tracking-tight">
        ¡Entrenamiento Completado!
      </h1>
      <p className="mt-1.5 text-sm text-center text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed">
        {getMessage()}
      </p>

      {elapsedMinutes !== null && elapsedMinutes > 0 && (
        <div className="mt-3 flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold px-3 py-1.5 rounded-full">
          <Timer size={14} />
          {elapsedMinutes} min
        </div>
      )}

      {pendingSets > 0 && (
        <p className="mt-4 w-full rounded-2xl border border-amber-300 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-center text-amber-900 dark:text-amber-200">
          {pendingSets === 1 ? "Quedó 1 serie sin marcar." : `Quedaron ${pendingSets} series sin marcar.`} Podés guardar igual o
          volver a completarlas.
        </p>
      )}

      {/* ── RPE selector ─────────────────────────────────────────── */}
      <div className="w-full mt-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 shadow-sm">
        <p className="text-sm font-bold text-slate-900 dark:text-white mb-1">
          ¿Qué tan difícil fue hoy? *
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          1 es muy fácil; 10, lo máximo que podías dar
        </p>

        {/* Grid 5x2 */}
        <div className="grid grid-cols-5 gap-2">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((value) => (
            <button
              key={value}
              onClick={() => setRpe(value)}
              className={cn(
                "h-12 flex items-center justify-center rounded-xl border-2 font-bold text-base transition-all active:scale-95 min-h-[44px]",
                rpeColor(rpe, value),
              )}
            >
              {value}
            </button>
          ))}
        </div>

        {/* Labels */}
        <div className="flex justify-between mt-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Fácil
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
            Muy duro
          </span>
        </div>

        {/* RPE label */}
        {rpe && (
          <div className="mt-3 flex items-center justify-center gap-2">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              {rpe}:
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {RPE_LABELS[rpe]}
            </span>
          </div>
        )}
      </div>

      {/* ── ¿Cómo te sentiste? ──────────────────────────────────── */}
      <div className="w-full mt-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 shadow-sm">
        <p className="text-sm font-bold text-slate-900 dark:text-white mb-4">
          ¿Cómo te sentiste? *
        </p>

        <div className="grid grid-cols-4 gap-2">
          {(
            [
              { value: "excelente" as const, emoji: "🔥", label: "Excelente" },
              { value: "normal" as const, emoji: "😊", label: "Normal" },
              { value: "fatigado" as const, emoji: "😓", label: "Fatigado" },
              { value: "molestia" as const, emoji: "🤕", label: "Molestia" },
            ] as const
          ).map(({ value, emoji, label }) => (
            <button
              key={value}
              onClick={() => setMood(value)}
              className={cn(
                "flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border-2 font-medium text-xs transition-all active:scale-95 min-h-[64px]",
                mood === value
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-primary/40",
              )}
            >
              <span className="text-2xl">{emoji}</span>
              <span className="text-xs leading-tight">{label}</span>
            </button>
          ))}
        </div>

        {/* Comentario libre */}
        <textarea
          value={moodComment}
          onChange={(e) => setMoodComment(e.target.value)}
          placeholder="Comentario opcional... (dolor, molestia, observación)"
          rows={2}
          className="mt-4 w-full text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary resize-none"
        />
      </div>

      {/* ── Week strip ───────────────────────────────────────────── */}
      <div className="w-full mt-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4 shadow-sm">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3 uppercase tracking-wide">
          Días esta semana
        </p>
        <div className="flex gap-1.5">
          {["L", "M", "X", "J", "V", "S", "D"].map((day, i) => {
            const isToday = i === todayDayOfWeek;
            const isCompleted = completedDaysOfWeek.has(i);

            return (
              <div
                key={day}
                className="flex-1 flex flex-col items-center gap-1"
              >
                <div
                  className={cn(
                    "w-full h-8 rounded-lg transition-all",
                    isToday
                      ? "bg-emerald-500 shadow-sm shadow-emerald-300 dark:shadow-emerald-900/40"
                      : isCompleted
                        ? "bg-primary/80"
                        : "bg-slate-100 dark:bg-slate-800",
                  )}
                />
                <span
                  className={cn(
                    "text-[10px] font-semibold",
                    isToday
                      ? "text-emerald-600 dark:text-emerald-400"
                      : isCompleted
                        ? "text-primary"
                        : "text-slate-300 dark:text-slate-600",
                  )}
                >
                  {day}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── CTA ─────────────────────────────────────────────────── */}
      <div className="w-full mt-6">
        <button
          onClick={handleGoHome}
          disabled={isSaving}
          className="w-full flex items-center justify-center gap-2 bg-primary text-white font-bold text-sm py-4 rounded-2xl shadow-lg shadow-primary/30 hover:bg-primary-hover active:scale-[0.98] transition-all min-h-[52px] disabled:opacity-70 disabled:cursor-not-allowed disabled:active:scale-100"
        >
          {isSaving ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Save size={18} />
          )}
          {isSaving ? "Guardando..." : "Guardar y volver al inicio"}
        </button>
        {currentDay && pendingDayId && (
          <button
            type="button"
            onClick={handleGoBack}
            disabled={isSaving}
            className="w-full mt-2 text-sm font-semibold text-slate-600 dark:text-slate-300 min-h-[48px]"
          >
            Volver al entrenamiento
          </button>
        )}
      </div>
    </div>
  );
}
