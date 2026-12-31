import { describe, expect, it } from "vitest";
import type { PlanExercise } from "@/lib/types";
import { pasteCircuit } from "./circuitBlocks";
import { computeFieldUpdate } from "./cellSelection";
import {
  findTimingError,
  hydrateTiming,
  moveToCircuit,
  overrideTiming,
  revertTiming,
  setCircuitTimed,
  setExerciseTimed,
  syncCircuitTiming,
  updateCircuitTiming,
  updateSegment,
  withTimingFallback,
} from "./planTiming";

// Criterios de specs/entrenamiento-por-tiempo (el número es el de tasks.md).
const ex = (id: string, over: Partial<PlanExercise> = {}): PlanExercise => ({
  id, day_id: "d1", stage_id: "", stage_name: "Fuerza", exercise_name: id, series: 2, reps: "10",
  carga: "", pause: "60", notes: "", order: Number(id.replace(/\D/g, "")) || 0, circuit_group: null, ...over,
});
const circuit = (...over: Partial<PlanExercise>[]) =>
  over.map((o, i) => ex(`e${i}`, { circuit_group: "A", ...o }));
const ids = (list: PlanExercise[]) => list.map((e) => e.id);
const times = (list: PlanExercise[]) => list.map((e) => [e.timing?.segments[0].work, e.timing?.segments[0].rest]);
const timed = (n = 3) => {
  const base = circuit(...Array.from({ length: n }, () => ({})));
  return updateCircuitTiming(setCircuitTimed(base, ids(base), true), ids(base), { work: 40, rest: 20 });
};

describe("circuito por tiempo en el planificador", () => {
  it("1.2: los tiempos del encabezado van a todos los ejercicios", () => {
    expect(times(timed())).toEqual([[40, 20], [40, 20], [40, 20]]);
    expect(timed().every((e) => e.timing?.scope === "circuit" && e.timing.segments[0].reps === 1)).toBe(true);
  });

  it("1.3: cambiar un ejercicio no toca al resto, y el encabezado ya no lo pisa", () => {
    let list = overrideTiming(timed(), "e1", { work: 30 });
    expect(times(list)).toEqual([[40, 20], [30, 20], [40, 20]]);
    list = updateCircuitTiming(list, ids(list), { work: 45 });
    expect(times(list)).toEqual([[45, 20], [30, 20], [45, 20]]);
    expect(times(revertTiming(list, "e1"))).toEqual([[45, 20], [45, 20], [45, 20]]);
  });

  it("1.3: el encabezado sigue siendo el del circuito aunque cambie el primer ejercicio", () => {
    const list = updateCircuitTiming(overrideTiming(timed(), "e0", { work: 30 }), ["e0", "e1", "e2"], { rest: 15 });
    expect(times(list)).toEqual([[30, 20], [40, 15], [40, 15]]);
  });

  it('1.8: Reps 40" y Carga 20" pasan a ser el trabajo y la pausa, y se vacían', () => {
    const list = circuit({ reps: '40"', carga: '20"' }, { reps: '40"', carga: '20"' });
    const next = setCircuitTimed(list, ids(list), true);
    expect(times(next)).toEqual([[40, 20], [40, 20]]);
    expect(next.map((e) => [e.reps, e.carga])).toEqual([["", ""], ["", ""]]);
  });

  it("1.8: una carga en kilos no se toca", () => {
    const list = circuit({ reps: '40"', carga: "20kg" }, {});
    expect(setCircuitTimed(list, ids(list), true)[0].carga).toBe("20kg");
  });

  it("1.9: volver a Por repeticiones recupera lo que había", () => {
    const list = circuit({ reps: "10", carga: '20"', pause: "15" }, { reps: "12", carga: "20kg", pause: "90" });
    const back = setCircuitTimed(setCircuitTimed(list, ids(list), true), ids(list), false);
    expect(back.map((e) => [e.reps, e.carga, e.pause])).toEqual([["10", '20"', "15"], ["12", "20kg", "90"]]);
    expect(back.every((e) => !e.timing)).toBe(true);
  });

  it("1.2: un ejercicio que se suma toma los tiempos, las series y el descanso del circuito", () => {
    const list = [...timed(2), ex("e9", { series: 5, pause: "10" })];
    const next = moveToCircuit(list, "e9", "A");
    expect(times(next)[2]).toEqual([40, 20]);
    expect(next[2]).toMatchObject({ series: 2, pause: "60", reps: "" });
  });

  it("1.9: un ejercicio que sale del circuito vuelve a repeticiones", () => {
    const next = moveToCircuit(timed(3), "e2", "");
    expect(next[2]).toMatchObject({ reps: "10", pause: "60" });
    expect(next[2].timing).toBeFalsy();
    expect(times(next.slice(0, 2))).toEqual([[40, 20], [40, 20]]);
  });

  it("1.2: cambiarle la letra a un circuito de un solo ejercicio no le saca los tiempos", () => {
    expect(times(moveToCircuit(timed(1), "e0", "B"))).toEqual([[40, 20]]);
  });

  it("8.1: un plan sin tiempos no se toca", () => {
    const list = circuit({}, {});
    expect(syncCircuitTiming(list)).toBe(list);
    expect(withTimingFallback(list)).toEqual(list);
  });
});

describe("ejercicio por tiempo en el planificador", () => {
  it("2.1: funciona en cualquier etapa y propone lo que ya estaba cargado", () => {
    const [bici] = setExerciseTimed([ex("e0", { stage_name: "Cardio", cardio_duration_min: 5, reps: "" })], "e0", true);
    expect(bici.timing).toMatchObject({ scope: "exercise", restKind: "pausa", startWith: "work" });
    const [plancha] = setExerciseTimed([ex("e0", { reps: '40"', carga: '20"' })], "e0", true);
    expect(plancha.timing?.segments[0]).toMatchObject({ work: 40, rest: 20 });
  });

  it("2.2: con el largo en minutos, cambiar un tiempo recalcula las repeticiones", () => {
    let list = setExerciseTimed([ex("e0", { stage_name: "Cardio", cardio_duration_min: 5, reps: "" })], "e0", true);
    list = updateSegment(updateSegment(list, "e0", 0, { work: 20 }), "e0", 0, { rest: 40 });
    expect(list[0].timing?.segments[0].reps).toBe(5);
    list = updateSegment(list, "e0", 0, { work: 10, rest: 20 });
    expect(list[0].timing?.segments[0].reps).toBe(10);
    list = updateSegment(updateSegment(list, "e0", 0, { reps: 4 }), "e0", 0, { work: 40 });
    expect(list[0].timing?.segments[0].reps).toBe(4); // el largo ya se eligió por repeticiones
  });

  it("1.10: la planilla de celdas no escribe en Reps de un ejercicio por tiempo", () => {
    const [plancha] = setExerciseTimed([ex("e0")], "e0", true);
    expect(computeFieldUpdate(plancha, "reps", "12")).toBeNull();
    expect(computeFieldUpdate(plancha, "carga", "12")).toEqual({ carga: "12" });
  });
});

describe("validar y guardar", () => {
  it("1.7: encuentra el ejercicio al que le falta un tiempo", () => {
    expect(findTimingError(timed())).toBeNull();
    expect(findTimingError(overrideTiming(timed(), "e1", { work: null }))?.id).toBe("e1");
    expect(findTimingError(overrideTiming(timed(), "e1", { rest: null }))?.id).toBe("e1");
    expect(findTimingError(timed().map((e) => ({ ...e, pause: "abc" })))?.id).toBe("e0");
    expect(findTimingError([ex("e0", { pause: "abc" })])).toBeNull();
  });

  it("8.3: guarda los tiempos y un texto para la app sin actualizar", () => {
    const saved = withTimingFallback(timed());
    expect(saved.map((e) => [e.reps, e.pause])).toEqual([['40" x 20"', "20"], ['40" x 20"', "20"], ['40" x 20"', "60"]]);
    expect(times(saved)).toEqual([[40, 20], [40, 20], [40, 20]]);
  });

  it("8.3: un ejercicio con intervalos conserva su descanso y no queda como cardio corrido", () => {
    let list = setExerciseTimed([ex("e0", { stage_name: "Cardio", cardio_duration_min: 5, reps: "" })], "e0", true);
    list = updateSegment(list, "e0", 0, { work: 20, rest: 40 });
    const [saved] = withTimingFallback(list);
    expect(saved).toMatchObject({ reps: "5' de 20\" x 40\"", pause: "60", cardio_duration_min: undefined });
    expect(saved.timing?.segments).toEqual([{ work: 20, rest: 40, reps: 5 }]);
  });

  it("7.1: al reabrir, el descanso entre series es el del último ejercicio", () => {
    const reopened = hydrateTiming(withTimingFallback(timed()));
    expect(reopened.map((e) => e.pause)).toEqual(["60", "60", "60"]);
    expect(withTimingFallback(reopened)).toEqual(withTimingFallback(timed()));
  });

  it("7.1: pegar un circuito en otro día conserva los tiempos, y no reemplaza filas con tiempos", () => {
    const copied = { letter: "A", exercises: overrideTiming(timed(2), "e1", { work: 30 }) };
    const target = setExerciseTimed([ex("x0", { day_id: "d2", exercise_name: "", series: "", reps: "", pause: "" })], "x0", true);
    let n = 0;
    const result = pasteCircuit(target, "d2", copied, () => `n${n++}`)!;
    expect(result.exercises).toHaveLength(3);
    expect(times(result.exercises.slice(1))).toEqual([[40, 20], [30, 20]]);
  });
});
