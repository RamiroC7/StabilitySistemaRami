import { describe, expect, it } from "vitest";
import type { Exercise, SeriesLog } from "../types";
import { doneSetsCount, nextInCircuit, pendingSetsCount, resumeIndex } from "./workoutProgress";
import { buildSetsDetail } from "./weightLog";

// specs/recorrido-entrenamiento/requirements.md
const ex = (id: string, sets: number, group: string | null = null): Exercise => ({
  id, name: id, category: "", restSeconds: 60, circuit_group: group,
  sets: Array.from({ length: sets }, (_, i) => ({ setNumber: i + 1, targetReps: "10" })),
});
const log = (...keys: string[]): SeriesLog => Object.fromEntries(keys.map((k) => [k, { kg: "", reps: "", done: true }]));

describe("circuito", () => {
  const circuit = [ex("a", 2, "A"), ex("b", 2, "A")];
  it("sigue el orden: a, b, y otra vez a", () => {
    expect(nextInCircuit(circuit, log())).toBe(0);
    expect(nextInCircuit(circuit, log("a-0"))).toBe(1);
    expect(nextInCircuit(circuit, log("a-0", "b-0"))).toBe(0);
  });
  it("1.2: con todo marcado no queda nada", () => {
    expect(nextInCircuit(circuit, log("a-0", "b-0", "a-1", "b-1"))).toBeNull();
  });
  it("1.3: vuelve a lo que quedó sin marcar", () => {
    expect(nextInCircuit(circuit, log("a-0", "a-1", "b-1"))).toBe(1);
  });
});

describe("2.2: dónde seguir", () => {
  const day = [ex("x", 2), ex("a", 1, "A"), ex("b", 1, "A"), ex("y", 1)];
  it("en el que quedó, aunque haya salteado los anteriores", () => {
    expect(resumeIndex(day, log(), 3)).toBe(3);
  });
  it("si ese ya está, el próximo pendiente", () => {
    expect(resumeIndex(day, log("x-0", "x-1", "a-0"), 0)).toBe(2);
    expect(resumeIndex(day, log("y-0"), 3)).toBe(0);
  });
  it("todo hecho: null", () => {
    expect(resumeIndex(day, log("x-0", "x-1", "a-0", "b-0", "y-0"), 0)).toBeNull();
  });
});

it("2.3 y 2.4: cuenta lo hecho y lo que falta", () => {
  expect(doneSetsCount(ex("x", 3), log("x-0", "x-2"))).toBe(2);
  expect(pendingSetsCount([ex("x", 3), ex("y", 2)], log("x-0", "x-2"))).toBe(3);
});

describe("repeticiones sin anotar", () => {
  const repsSaved = (targetReps: string, kg = "20", reps = "") => {
    const exercise = { ...ex("x", 1), sets: [{ setNumber: 1, targetReps }] };
    return buildSetsDetail(exercise, () => ({ kg, reps }))?.[0];
  };
  it.each([["10", "10"], ["12 ", "12"], ["10-12", "10"], ["10/8", "8"], ["12 lado", "12"], ["10Lado", "10"]])(
    "4.4: planeadas %s, guarda %s",
    (planned, saved) => expect(repsSaved(planned)).toMatchObject({ kg: 20, actual_reps: saved }),
  );
  it.each(["Max", "RIR 2", '15"', "1'", "30s", '10+10"', "3x10 / 2x12", ""])("4.5: con %s guarda solo los kilos", (planned) =>
    expect(repsSaved(planned)).toMatchObject({ kg: 20, actual_reps: null }),
  );
  it("lo anotado vale más que lo planeado, y sin kilos no se guarda nada", () => {
    expect(repsSaved("10", "20", "7")?.actual_reps).toBe("7");
    expect(repsSaved("10", "")).toBeUndefined();
  });
  it("no completa las series sin kilos", () => {
    const sets = buildSetsDetail(ex("x", 2), (i) => (i === 0 ? { kg: "20", reps: "" } : undefined));
    expect(sets?.map((set) => set.actual_reps)).toEqual(["10", null]);
  });
});

it("4.2: 12,5 kg con coma es 12.5", () => {
  expect(buildSetsDetail(ex("x", 1), () => ({ kg: "12,5", reps: "8" }))?.[0].kg).toBe(12.5);
});
