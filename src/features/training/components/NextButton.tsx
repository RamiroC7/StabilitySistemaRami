import { ArrowRight, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";

interface NextButtonProps {
  /** Hay otro ejercicio después; si no, termina el entrenamiento. */
  hasNext: boolean;
  /** Ya no queda nada por marcar acá: seguir pasa a ser lo principal. */
  isFinished: boolean;
  onClick: () => void;
}

/** Botón de abajo para seguir, igual en todas las pantallas de ejercicio. */
export default function NextButton({ hasNext, isFinished, onClick }: NextButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex-1 flex items-center justify-center gap-2 font-bold text-sm py-3.5 rounded-2xl active:scale-[0.98] transition-all min-h-[52px]",
        isFinished
          ? "bg-primary text-white shadow-lg shadow-primary/30 hover:bg-primary-hover"
          : "bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200",
      )}
    >
      {hasNext ? <ArrowRight size={18} aria-hidden="true" /> : <Trophy size={18} aria-hidden="true" />}
      {hasNext ? "Siguiente Ejercicio" : "Finalizar Entrenamiento"}
    </button>
  );
}
