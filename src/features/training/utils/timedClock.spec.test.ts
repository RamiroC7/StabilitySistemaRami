import { afterEach, describe, expect, it, vi } from "vitest";
import type { Exercise } from "@/features/training/types";
import type { ExerciseTiming } from "@/lib/exerciseTiming";
import { cueBetween, elapsedAt, pauseRun, resumeRun, skipPhase, startRun } from "./timedClock";
import { keepScreenOn } from "./screenWakeLock";
import { buildSetsDetail, repsLabel } from "./weightLog";
import { buildTimeline, locatePhase } from "./timeline";

// Criterios 5.8 a 5.11 y 5.16 de specs/entrenamiento-por-tiempo, con hora simulada.
const timing: ExerciseTiming = {
  v: 1, scope: "circuit", restKind: "pausa", startWith: "work", segmentsAre: "tramos",
  segments: [{ work: 40, rest: 20, reps: 1 }],
};
// 10 cuenta previa · 40 · 20 · 40 · 20 · 60 descanso · 40 · 20 · 40
const phases = buildTimeline([{ timing }, { timing }], 2, 60);
const T0 = 1_000_000;
const s = (seconds: number) => T0 + seconds * 1000;

describe("reloj", () => {
  it("5.11: la etapa sale de la hora real, aunque la app haya estado cerrada", () => {
    const run = startRun("b", 0, T0);
    expect(locatePhase(phases, elapsedAt(run, s(5)))?.index).toBe(0);
    // Vuelve 65 segundos después: 10 + 40 + 15 de los 20 de pausa.
    expect(locatePhase(phases, elapsedAt(run, s(65)))).toEqual({ index: 2, remaining: 5 });
  });

  it("5.9: en pausa el tiempo no corre, y al reanudar sigue donde estaba", () => {
    const paused = pauseRun(startRun("b", 0, T0), s(30));
    expect(elapsedAt(paused, s(500))).toBe(30_000);
    expect(elapsedAt(resumeRun(paused, s(500)), s(501))).toBe(31_000);
    expect(pauseRun(paused, s(900))).toEqual(paused);
  });

  it("5.9: saltar va al comienzo de la etapa siguiente, corriendo o en pausa", () => {
    const run = skipPhase(startRun("b", 0, T0), phases, s(30));
    expect(elapsedAt(run, s(30))).toBe(50_000);
    expect(elapsedAt(run, s(31))).toBe(51_000);
    const paused = skipPhase(pauseRun(startRun("b", 0, T0), s(30)), phases, s(30));
    expect(paused).toMatchObject({ elapsedMs: 50_000, runningSince: null });
  });
});

describe("avisos", () => {
  it("5.8: avisa cuando faltan 3, 2 y 1 segundos y al cambiar de etapa", () => {
    // El primer trabajo va de los 10 a los 50 segundos.
    const at = (seconds: number) => cueBetween(phases, seconds * 1000 - 200, seconds * 1000 + 50);
    expect([46, 47, 48, 49, 50, 51].map(at)).toEqual([null, "warning", "warning", "warning", "change", null]);
  });

  it("5.8: avisa también al terminar", () => {
    expect(cueBetween(phases, 289_900, 290_100)).toBe("change");
  });

  it("5.11: al volver a la app no repite los avisos que pasaron", () => {
    expect(cueBetween(phases, 5_000, 65_000)).toBeNull();
  });
});

describe("pantalla prendida", () => {
  afterEach(() => vi.unstubAllGlobals());
  const flush = () => new Promise((resolve) => setTimeout(resolve));

  it("5.10: la mantiene prendida, la vuelve a pedir al volver a la app y la suelta al terminar", async () => {
    const release = vi.fn().mockResolvedValue(undefined);
    const request = vi.fn().mockResolvedValue({ release });
    const listeners = new Map<string, () => void>();
    vi.stubGlobal("navigator", { wakeLock: { request } });
    vi.stubGlobal("document", {
      visibilityState: "visible",
      addEventListener: (name: string, fn: () => void) => listeners.set(name, fn),
      removeEventListener: (name: string) => listeners.delete(name),
    });
    const stop = keepScreenOn();
    await flush();
    expect(request).toHaveBeenCalledTimes(1);
    listeners.get("visibilitychange")!();
    await flush();
    expect(request).toHaveBeenCalledTimes(2);
    release.mockClear();
    stop();
    await flush();
    expect(release).toHaveBeenCalledTimes(1);
    expect(listeners.size).toBe(0);
  });

  it("5.10: sin soporte, o si el teléfono lo niega, sigue sin errores", async () => {
    vi.stubGlobal("document", { visibilityState: "visible", addEventListener: vi.fn(), removeEventListener: vi.fn() });
    vi.stubGlobal("navigator", {});
    expect(() => keepScreenOn()()).not.toThrow();
    vi.stubGlobal("navigator", { wakeLock: { request: vi.fn().mockRejectedValue(new Error("batería baja")) } });
    const stop = keepScreenOn();
    await flush();
    expect(stop).not.toThrow();
  });
});

describe("peso", () => {
  const exercise = (over: Partial<Exercise>): Exercise => ({
    id: "e1", name: "Swing", category: "", restSeconds: 60,
    sets: [1, 2].map((setNumber) => ({ setNumber, targetReps: '40" x 20"' })), ...over,
  });

  it("5.16: en un ejercicio por tiempo el peso se guarda sin repeticiones", () => {
    const sets = buildSetsDetail(exercise({ timing }), (i) => (i === 0 ? { kg: "16", reps: "" } : undefined));
    expect(sets).toEqual([
      { set_number: 1, target_reps: '40" x 20"', actual_reps: null, kg: 16 },
      { set_number: 2, target_reps: '40" x 20"', actual_reps: null, kg: null },
    ]);
    expect(buildSetsDetail(exercise({ timing }), () => undefined)).toBeNull();
  });

  it("8.1: en los demás sigue haciendo falta peso y repeticiones", () => {
    expect(buildSetsDetail(exercise({}), () => ({ kg: "16", reps: "" }))).toBeNull();
    expect(buildSetsDetail(exercise({}), () => ({ kg: "16", reps: "8" }))?.[0]).toMatchObject({ actual_reps: "8", kg: 16 });
  });

  it("5.16: en el progreso los tiempos no se muestran como repeticiones", () => {
    expect(repsLabel('40" x 20"', " reps")).toBe('40" x 20"');
    expect(repsLabel("10", " reps")).toBe("10 reps");
  });
});
