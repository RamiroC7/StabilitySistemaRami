import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PlanExercise } from "./types";

const KEY = "planner_circuit_clipboard";
let stored: Map<string, string>;
let onStorage: (e: { key: string | null }) => void;

const ex = (name: string): PlanExercise => ({
  id: `id-${name}`, day_id: "d1", stage_id: "s1", exercise_name: name, series: 3, reps: "10",
  carga: "", pause: "60", notes: "", order: 5, circuit_group: "A",
});

/** Importa el módulo de cero, como al recargar la página. */
async function load() {
  vi.resetModules();
  return import("./circuitClipboard");
}

beforeEach(() => {
  stored = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => stored.get(k) ?? null,
    setItem: (k: string, v: string) => void stored.set(k, v),
    removeItem: (k: string) => void stored.delete(k),
  });
  vi.stubGlobal("window", { addEventListener: (_: string, cb: typeof onStorage) => (onStorage = cb) });
});
afterEach(() => vi.unstubAllGlobals());

describe("circuitClipboard", () => {
  it("copia sin id, día, orden ni letra, y sobrevive a recargar", async () => {
    expect((await load()).copyCircuit("B", [ex("Remo")])).toBe(true);
    const copied = (await load()).getCopiedCircuit();
    expect(copied?.letter).toBe("B");
    expect(copied?.exercises).toEqual([
      { stage_id: "s1", exercise_name: "Remo", series: 3, reps: "10", carga: "", pause: "60", notes: "" },
    ]);
  });

  it("la copia no cambia si se edita el original, y copiar otro la reemplaza", async () => {
    const clip = await load();
    const original = ex("Remo");
    clip.copyCircuit("A", [original]);
    original.reps = "99";
    expect(clip.getCopiedCircuit()?.exercises[0].reps).toBe("10");
    clip.copyCircuit("C", [ex("Press")]);
    expect(clip.getCopiedCircuit()?.exercises.map((e) => e.exercise_name)).toEqual(["Press"]);
  });

  it("sin ningún nombre no copia y conserva lo anterior", async () => {
    const clip = await load();
    clip.copyCircuit("A", [ex("Remo")]);
    expect(clip.copyCircuit("B", [ex(" ")])).toBe(false);
    expect(clip.getCopiedCircuit()?.letter).toBe("A");
  });

  it("borrar limpia la memoria y lo guardado", async () => {
    const clip = await load();
    clip.copyCircuit("A", [ex("Remo")]);
    clip.clearCopiedCircuit();
    expect(clip.getCopiedCircuit()).toBeNull();
    expect(stored.size).toBe(0);
  });

  it("lo guardado dañado cuenta como nada copiado", async () => {
    for (const bad of ["{no es json", "null", "{}", '{"letter":"A","exercises":[]}', '{"letter":"A","exercises":[null]}']) {
      stored.set(KEY, bad);
      expect((await load()).getCopiedCircuit()).toBeNull();
    }
  });

  it("sin localStorage funciona en memoria", async () => {
    const fail = () => {
      throw new Error("bloqueado");
    };
    vi.stubGlobal("localStorage", { getItem: fail, setItem: fail, removeItem: fail });
    const clip = await load();
    expect(clip.copyCircuit("A", [ex("Remo")])).toBe(true);
    expect(clip.getCopiedCircuit()?.letter).toBe("A");
    clip.clearCopiedCircuit();
    expect(clip.getCopiedCircuit()).toBeNull();
  });

  it("se entera de lo que copia o borra otra ventana", async () => {
    const clip = await load();
    stored.set(KEY, JSON.stringify({ letter: "D", exercises: [{ exercise_name: "Remo" }] }));
    onStorage({ key: KEY });
    expect(clip.getCopiedCircuit()?.letter).toBe("D");
    stored.clear();
    onStorage({ key: null });
    expect(clip.getCopiedCircuit()).toBeNull();
  });
});
