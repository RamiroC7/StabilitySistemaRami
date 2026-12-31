// Circuito copiado en el planificador (specs/copiar-circuito).
//
// Vive fuera de la pantalla y se guarda en localStorage: así se puede copiar en
// un plan, ir a la Biblioteca, abrir otro (o recargar) y pegarlo ahí. Está en
// `lib` porque authStore lo borra al cerrar sesión.
import { create } from "zustand";
import type { PlanExercise } from "./types";

/** Un ejercicio sin lo que depende del lugar donde se pega. */
export type CopiedExercise = Omit<PlanExercise, "id" | "day_id" | "order" | "circuit_group">;

export interface CopiedCircuit {
  letter: string;
  exercises: CopiedExercise[];
}

export const CIRCUIT_CLIPBOARD_KEY = "planner_circuit_clipboard";

function read(): CopiedCircuit | null {
  try {
    const parsed = JSON.parse(localStorage.getItem(CIRCUIT_CLIPBOARD_KEY) ?? "null") as CopiedCircuit | null;
    const isValid =
      typeof parsed?.letter === "string" &&
      Array.isArray(parsed.exercises) &&
      parsed.exercises.length > 0 &&
      parsed.exercises.every((ex) => typeof ex?.exercise_name === "string");
    return isValid ? parsed : null;
  } catch {
    return null;
  }
}

const useClipboardStore = create<{ copied: CopiedCircuit | null }>(() => ({ copied: read() }));

// Otra ventana del navegador copió un circuito o cerró la sesión (key null = clear()).
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === CIRCUIT_CLIPBOARD_KEY || e.key === null) useClipboardStore.setState({ copied: read() });
  });
}

/** Devuelve false, sin tocar lo copiado antes, si ningún ejercicio tiene nombre. */
export function copyCircuit(letter: string, exercises: PlanExercise[]): boolean {
  if (!exercises.some((ex) => ex.exercise_name.trim())) return false;

  const copied: CopiedCircuit = {
    letter,
    exercises: exercises.map((ex) => {
      const copy: Partial<PlanExercise> = { ...ex };
      delete copy.id;
      delete copy.day_id;
      delete copy.order;
      delete copy.circuit_group;
      return copy as CopiedExercise;
    }),
  };
  useClipboardStore.setState({ copied });
  try {
    localStorage.setItem(CIRCUIT_CLIPBOARD_KEY, JSON.stringify(copied));
  } catch {
    // Sin localStorage o sin espacio: sirve igual hasta recargar la página.
  }
  return true;
}

export function getCopiedCircuit(): CopiedCircuit | null {
  return useClipboardStore.getState().copied;
}

export function useCopiedCircuit(): CopiedCircuit | null {
  return useClipboardStore((s) => s.copied);
}

export function clearCopiedCircuit(): void {
  useClipboardStore.setState({ copied: null });
  try {
    localStorage.removeItem(CIRCUIT_CLIPBOARD_KEY);
  } catch {
    // Sin localStorage no hay nada guardado que borrar.
  }
}
