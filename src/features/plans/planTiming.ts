// Ejercicios y circuitos por tiempo en el planificador
// (specs/entrenamiento-por-tiempo). Funciones puras: reciben la lista de
// ejercicios del plan y devuelven la nueva.
//
// En un circuito por tiempo, `series` y `pause` (descanso entre series) son
// iguales en todos sus ejercicios mientras se edita. Al guardar, `pause` de los
// que no son el último pasa a ser la pausa entre ejercicios, como en cualquier
// circuito (ver withTimingFallback).
import type { PlanExercise } from "@/lib/types";
import {
  formatSeconds,
  isTimeText,
  parsePauseToSeconds,
  parseSeconds,
  parseTiming,
  pauseText,
  repsForSeconds,
  segmentSeconds,
  timingSummary,
  type DraftTiming,
  type TimingSegment,
} from "@/lib/exerciseTiming";
import { getBlocksForActiveDay } from "./circuitBlocks";

export type DraftSegment = TimingSegment<number | null>;

/** Cambios que se hacen desde el encabezado del circuito o desde una fila. */
export type CircuitTimingPatch = Partial<Pick<DraftSegment, "work" | "rest"> & Pick<DraftTiming, "restKind">>;

export function isTimedCircuit(exercises: PlanExercise[]): boolean {
  return exercises.some((ex) => ex.timing?.scope === "circuit");
}

/** Tiempos del encabezado: los del primer ejercicio que no tiene tiempos propios. */
export function headerTiming(circuit: PlanExercise[]): DraftTiming | null {
  const timed = circuit.filter((ex) => ex.timing?.scope === "circuit");
  return (timed.find((ex) => !ex.timing?.custom) ?? timed[0])?.timing ?? null;
}

function newTiming(scope: DraftTiming["scope"], segment: DraftSegment): DraftTiming {
  return { v: 1, scope, restKind: "pausa", startWith: "work", segments: [segment], segmentsAre: "tramos" };
}

/** Trabajo y pausa que ya estaban escritos en Reps y Carga. */
function writtenTimes(ex: PlanExercise): { work: number | null; rest: number | null } {
  return {
    work: isTimeText(ex.reps) ? parseSeconds(ex.reps) : null,
    rest: isTimeText(ex.carga) ? parseSeconds(ex.carga) : null,
  };
}

/** Pone tiempos a un ejercicio, saca lo que ya no corresponde y lo deja a mano para volver. */
function withTiming(ex: PlanExercise, timing: DraftTiming): PlanExercise {
  const { reps, carga, pause, cardio_duration_min } = ex;
  return {
    ...ex,
    reps: "",
    carga: isTimeText(carga) ? "" : carga,
    timing,
    timing_backup: ex.timing_backup ?? { reps, carga, pause, cardio_duration_min },
  };
}

/** Vuelve a repeticiones con lo que había antes, o con lo más parecido si ya venía guardado por tiempo. */
function withoutTiming(ex: PlanExercise): PlanExercise {
  const backup = ex.timing_backup;
  const next = { ...ex };
  delete next.timing;
  delete next.timing_backup;
  if (backup) {
    return { ...next, ...backup, carga: ex.carga && ex.carga !== "-" ? ex.carga : backup.carga };
  }
  const segment = ex.timing?.segments[0];
  return { ...next, reps: segment?.work ? formatSeconds(segment.work) : "" };
}

function mapIds(
  exercises: PlanExercise[],
  ids: string[],
  update: (ex: PlanExercise) => PlanExercise,
): PlanExercise[] {
  const targets = new Set(ids);
  return exercises.map((ex) => (targets.has(ex.id) ? update(ex) : ex));
}

function pick(exercises: PlanExercise[], ids: string[]): PlanExercise[] {
  return ids.flatMap((id) => exercises.find((ex) => ex.id === id) ?? []);
}

// ─── Circuito ────────────────────────────────────────────────────────────────

/** Pasa un circuito a "Por tiempo" o "Por repeticiones". `ids` van en el orden del circuito. */
export function setCircuitTimed(exercises: PlanExercise[], ids: string[], timed: boolean): PlanExercise[] {
  const circuit = pick(exercises, ids);
  const last = circuit[circuit.length - 1];

  if (!timed) {
    return mapIds(exercises, ids, (ex) => {
      const restored = withoutTiming(ex);
      if (ex.id === last.id) return { ...restored, pause: ex.pause };
      if (ex.timing_backup) return restored;
      return { ...restored, pause: pauseText(ex.timing?.segments[0].rest ?? 0) };
    });
  }

  const written = circuit.map(writtenTimes);
  const work = written.find((t) => t.work !== null)?.work ?? null;
  const pauseBetween = circuit.length > 1 ? parsePauseToSeconds(circuit[0].pause) : 0;
  const rest = written.find((t) => t.rest !== null)?.rest ?? pauseBetween;

  return mapIds(exercises, ids, (ex) => {
    const own = writtenTimes(ex);
    const segment = { work: own.work ?? work, rest: own.rest ?? rest, reps: 1 };
    const custom = segment.work !== work || segment.rest !== rest;
    const timing = newTiming("circuit", segment);
    return { ...withTiming(ex, custom ? { ...timing, custom } : timing), pause: last.pause };
  });
}

function applyPatch(timing: DraftTiming, { restKind, ...times }: CircuitTimingPatch): DraftTiming {
  const next = { ...timing, segments: [{ ...timing.segments[0], ...times }] };
  return restKind ? { ...next, restKind } : next;
}

/** Cambia los tiempos desde el encabezado. Los ejercicios con tiempos propios conservan los suyos. */
export function updateCircuitTiming(
  exercises: PlanExercise[],
  ids: string[],
  patch: CircuitTimingPatch,
): PlanExercise[] {
  return mapIds(exercises, ids, (ex) => {
    if (!ex.timing) return ex;
    // Pausa o suave vale para todo el circuito.
    const own: CircuitTimingPatch = ex.timing.custom ? { restKind: patch.restKind } : patch;
    return { ...ex, timing: applyPatch(ex.timing, own) };
  });
}

function circuitOf(exercises: PlanExercise[], id: string): PlanExercise[] {
  const target = exercises.find((ex) => ex.id === id);
  if (!target) return [];
  for (const block of getBlocksForActiveDay(exercises.filter((ex) => ex.day_id === target.day_id))) {
    if (block.type === "circuit" && block.exercises.some((ex) => ex.id === id)) return block.exercises;
  }
  return [];
}

/** Cambia el trabajo o la pausa de un solo ejercicio del circuito. */
export function overrideTiming(
  exercises: PlanExercise[],
  id: string,
  patch: Pick<CircuitTimingPatch, "work" | "rest">,
): PlanExercise[] {
  // Si es el único que sigue al encabezado, cambiarlo es cambiar el encabezado.
  const others = circuitOf(exercises, id).filter((ex) => ex.id !== id && ex.timing && !ex.timing.custom);
  return mapIds(exercises, [id], (ex) =>
    ex.timing ? { ...ex, timing: { ...applyPatch(ex.timing, patch), custom: others.length > 0 } } : ex,
  );
}

/** Devuelve un ejercicio a los tiempos del encabezado. */
export function revertTiming(exercises: PlanExercise[], id: string): PlanExercise[] {
  const header = headerTiming(circuitOf(exercises, id));
  return header ? mapIds(exercises, [id], (ex) => ({ ...ex, timing: header })) : exercises;
}

/**
 * Deja parejos los circuitos por tiempo: todos sus ejercicios con tiempos, y las
 * mismas series y descanso. Un ejercicio que quedó fuera de un circuito vuelve a
 * repeticiones. Devuelve la misma lista si no hay nada que cambiar.
 */
export function syncCircuitTiming(exercises: PlanExercise[]): PlanExercise[] {
  if (!isTimedCircuit(exercises)) return exercises;
  const updates = new Map<string, PlanExercise>();

  for (const dayId of new Set(exercises.map((ex) => ex.day_id))) {
    for (const block of getBlocksForActiveDay(exercises.filter((ex) => ex.day_id === dayId))) {
      if (block.type === "single") {
        if (block.exercise.timing?.scope === "circuit") updates.set(block.id, withoutTiming(block.exercise));
        continue;
      }
      const header = headerTiming(block.exercises);
      const reference = block.exercises.find((ex) => ex.timing?.scope === "circuit");
      if (!header || !reference) continue;
      const { series, pause } = reference;
      for (const ex of block.exercises) {
        if (ex.timing !== header && ex.timing?.scope !== "circuit") {
          updates.set(ex.id, { ...withTiming(ex, header), series, pause });
        } else if (ex.series !== series || ex.pause !== pause) {
          updates.set(ex.id, { ...ex, series, pause });
        }
      }
      // Si se borró el que daba los tiempos, el encabezado pasa a ser el primero.
      if (header.custom) {
        updates.set(reference.id, { ...reference, timing: { ...header, custom: false } });
      }
    }
  }

  return updates.size === 0 ? exercises : exercises.map((ex) => updates.get(ex.id) ?? ex);
}

/** Cambia el circuito de un ejercicio, que toma la forma de trabajo del circuito al que llega. */
export function moveToCircuit(exercises: PlanExercise[], id: string, letter: string): PlanExercise[] {
  const moved = mapIds(exercises, [id], (ex) => ({ ...ex, circuit_group: letter }));
  const isAlone = circuitOf(moved, id).length === 1;
  const detached = isAlone
    ? moved
    : mapIds(moved, [id], (ex) => (ex.timing?.scope === "circuit" ? withoutTiming(ex) : ex));
  return syncCircuitTiming(detached);
}

// ─── Ejercicio con intervalos ────────────────────────────────────────────────

export function setExerciseTimed(exercises: PlanExercise[], id: string, timed: boolean): PlanExercise[] {
  return mapIds(exercises, [id], (ex) => {
    if (!timed) return withoutTiming(ex);
    const minutes = Number(ex.cardio_duration_min) || 0;
    const target = minutes > 0 ? minutes * 60 : null;
    return withTiming(ex, newTiming("exercise", withLength({ ...writtenTimes(ex), reps: null, target })));
  });
}

/** Si el largo se definió por minutos, calcula las repeticiones que más se acercan. */
function withLength(segment: DraftSegment): DraftSegment {
  const { work, rest, target } = segment;
  if (target == null) return segment;
  if (!work || rest === null) return { ...segment, reps: null };
  return { ...segment, reps: repsForSeconds({ work, rest, reps: 1 }, target) };
}

function updateTiming(
  exercises: PlanExercise[],
  id: string,
  update: (timing: DraftTiming) => DraftTiming,
): PlanExercise[] {
  return mapIds(exercises, [id], (ex) => {
    if (!ex.timing) return ex;
    const timing = update(ex.timing);
    return { ...ex, timing, series: timing.segmentsAre === "series" ? timing.segments.length : ex.series };
  });
}

export function updateExerciseTiming(
  exercises: PlanExercise[],
  id: string,
  patch: Partial<Pick<DraftTiming, "restKind" | "startWith" | "segmentsAre">>,
): PlanExercise[] {
  return updateTiming(exercises, id, (timing) => ({ ...timing, ...patch }));
}

/** Cambia un tramo. `target` fija el largo en segundos; `reps` lo fija en repeticiones. */
export function updateSegment(
  exercises: PlanExercise[],
  id: string,
  index: number,
  patch: Partial<DraftSegment>,
): PlanExercise[] {
  return updateTiming(exercises, id, (timing) => ({
    ...timing,
    segments: timing.segments.map((segment, i) => {
      if (i !== index) return segment;
      return "reps" in patch ? { ...segment, ...patch, target: null } : withLength({ ...segment, ...patch });
    }),
  }));
}

export function addSegment(exercises: PlanExercise[], id: string): PlanExercise[] {
  return updateTiming(exercises, id, (timing) => ({
    ...timing,
    segments: [...timing.segments, { work: null, rest: null, reps: null }],
  }));
}

export function removeSegment(exercises: PlanExercise[], id: string, index: number): PlanExercise[] {
  return updateTiming(exercises, id, (timing) => {
    const segments = timing.segments.filter((_, i) => i !== index);
    return { ...timing, segments, segmentsAre: segments.length > 1 ? timing.segmentsAre : "tramos" };
  });
}

/** Duración de un tramo, o null si todavía está incompleto. */
export function draftSegmentSeconds({ work, rest, reps }: DraftSegment): number | null {
  return work && rest !== null && reps ? segmentSeconds({ work, rest, reps }) : null;
}

// ─── Validar, guardar y abrir ────────────────────────────────────────────────

/** Segundos del descanso entre series de un circuito por tiempo. Vacío = 0; null = no se entiende. */
export function circuitRestSeconds(pause: string): number | null {
  if (!pause || pause === "-") return 0;
  return parsePauseToSeconds(pause) || parseSeconds(pause);
}

/** Primer ejercicio con un tiempo que falta o no se entiende. */
export function findTimingError(exercises: PlanExercise[]): PlanExercise | null {
  return (
    exercises.find((ex) => {
      if (!ex.timing) return false;
      const badRest = ex.timing.scope === "circuit" && circuitRestSeconds(ex.pause) === null;
      return badRest || parseTiming(ex.timing) === null;
    }) ?? null
  );
}

/**
 * Lo que se guarda: los tiempos validados y, en `reps` y `pause`, los mismos
 * tiempos en texto para la app sin actualizar, el PDF y el asistente.
 */
export function withTimingFallback(exercises: PlanExercise[]): PlanExercise[] {
  if (!exercises.some((ex) => ex.timing)) return exercises;
  const lastOfCircuit = new Set<string>();
  for (const dayId of new Set(exercises.map((ex) => ex.day_id))) {
    for (const block of getBlocksForActiveDay(exercises.filter((ex) => ex.day_id === dayId))) {
      if (block.type === "circuit") lastOfCircuit.add(block.exercises[block.exercises.length - 1].id);
    }
  }

  return exercises.map((ex) => {
    const timing = parseTiming(ex.timing);
    if (!timing) return ex;
    const saved = { ...ex, timing, reps: timingSummary(timing), cardio_duration_min: undefined };
    const isBetweenExercises = timing.scope === "circuit" && !lastOfCircuit.has(ex.id);
    return isBetweenExercises ? { ...saved, pause: pauseText(timing.segments[0].rest) } : saved;
  });
}

/** Prepara un plan guardado para editarlo: el descanso entre series vuelve a estar en todo el circuito. */
export function hydrateTiming(exercises: PlanExercise[]): PlanExercise[] {
  let next = exercises.map((ex) => (ex.timing ? { ...ex, timing: parseTiming(ex.timing) } : ex));
  for (const dayId of new Set(exercises.map((ex) => ex.day_id))) {
    for (const block of getBlocksForActiveDay(next.filter((ex) => ex.day_id === dayId))) {
      if (block.type !== "circuit" || !isTimedCircuit(block.exercises)) continue;
      const { pause } = block.exercises[block.exercises.length - 1];
      next = mapIds(next, block.exercises.map((ex) => ex.id), (ex) => ({ ...ex, pause }));
    }
  }
  return syncCircuitTiming(next);
}
