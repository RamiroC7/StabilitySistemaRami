import { describe, expect, it } from "vitest";
import {
  buildTimeline,
  completedSeries,
  locatePhase,
  seriesSeconds,
  totalSeconds,
  type Phase,
  type TimedExercise,
} from "./timeline";
import type { ExerciseTiming } from "@/lib/exerciseTiming";

// Casos C1 a C10 y criterios de specs/entrenamiento-por-tiempo. Los tiempos
// esperados están calculados a mano desde la spec.
const circuit = (work: number, rest: number): TimedExercise => ({
  timing: {
    v: 1, scope: "circuit", restKind: "pausa", startWith: "work", segmentsAre: "tramos",
    segments: [{ work, rest, reps: 1 }],
  },
});
const single = (segments: [number, number, number][], over: Partial<ExerciseTiming> = {}): TimedExercise => ({
  timing: {
    v: 1, scope: "exercise", restKind: "pausa", startWith: "work", segmentsAre: "tramos",
    segments: segments.map(([work, rest, reps]) => ({ work, rest, reps })),
    ...over,
  },
});
const LETTER = { prep: "P", work: "T", rest: "p", seriesRest: "D" };
/** "P10 T40 p20 D60": cuenta previa, trabajo, pausa y descanso entre series. */
const text = (phases: Phase[]) => phases.map((p) => LETTER[p.kind] + p.seconds).join(" ");
const five = Array.from({ length: 5 }, () => circuit(40, 20));

describe("circuito por tiempo", () => {
  it("1.4 (C1): 5 ejercicios de 40/20, 2 series y 60 de descanso dan 5' por serie y 10'40\" en total", () => {
    expect(seriesSeconds(five)).toBe(300);
    expect(totalSeconds(buildTimeline(five, 2, 60))).toBe(640);
  });

  it("5.2, 5.3 y 5.7: cuenta previa, una vuelta por serie, última pausa y descanso, y termina en el último trabajo", () => {
    const phases = buildTimeline([circuit(40, 20), circuit(40, 20)], 2, 60);
    expect(text(phases)).toBe("P10 T40 p20 T40 p20 D60 T40 p20 T40");
    expect(phases.map((p) => p.series)).toEqual([0, 0, 0, 0, 0, 1, 1, 1, 1]);
  });

  it("5.6: en cada pausa o descanso el ejercicio es el que viene", () => {
    const phases = buildTimeline([circuit(40, 20), circuit(40, 20)], 2, 60);
    expect(phases.map((p) => p.exercise)).toEqual([0, 0, 1, 1, 0, 0, 0, 1, 1]);
  });

  it("1.3 (C2): un ejercicio puede tener otros tiempos", () => {
    expect(text(buildTimeline([circuit(40, 20), circuit(30, 15)], 1, 0))).toBe("P10 T40 p20 T30");
    expect(seriesSeconds([circuit(40, 20), circuit(30, 15)])).toBe(105);
  });

  it("1.6 (C10): sin pausa y sin descanso entre series", () => {
    expect(text(buildTimeline([circuit(40, 0), circuit(40, 0)], 2, 0))).toBe("P10 T40 T40 T40 T40");
  });
});

describe("un solo ejercicio", () => {
  it("2.1 (C3): 2 series de 5' de 20x40", () => {
    const eliptico = [single([[20, 40, 5]])];
    expect(seriesSeconds(eliptico)).toBe(300);
    const phases = buildTimeline(eliptico, 2, 60);
    expect(phases.filter((p) => p.kind === "work")).toHaveLength(10);
    expect(phases.filter((p) => p.kind === "seriesRest")).toHaveLength(1);
    expect(totalSeconds(phases)).toBe(620); // 300 + 60 + 300 - 40 de pausa final
  });

  it("5.7 (C4): si la pausa es suave, la última se cumple entera", () => {
    expect(text(buildTimeline([single([[30, 30, 2]], { restKind: "suave" })], 1, 0))).toBe("P10 T30 p30 T30 p30");
  });

  it("3.2 (C5): puede empezar por la parte suave", () => {
    const phases = buildTimeline([single([[30, 30, 2]], { restKind: "suave", startWith: "rest" })], 1, 0);
    expect(text(phases)).toBe("P10 p30 T30 p30 T30");
  });

  it("4.1 y 4.2 (C6): los tramos van en orden y sin descanso extra", () => {
    const phases = buildTimeline([single([[20, 10, 2], [30, 30, 2]])], 2, 60);
    expect(text(phases)).toBe("P10 T20 p10 T20 p10 T30 p30 T30 p30 D60 T20 p10 T20 p10 T30 p30 T30");
  });

  it("4.3 (C7): un tramo por serie, con el descanso en el medio", () => {
    const phases = buildTimeline([single([[10, 20, 2], [30, 30, 1]], { segmentsAre: "series" })], 2, 60);
    expect(text(phases)).toBe("P10 T10 p20 T10 p20 D60 T30");
  });

  it("6.1 (C8): dentro de un circuito de fuerza corre solo la serie que toca", () => {
    const bici = [single([[15, 15, 4]], { restKind: "suave" })];
    const phases = buildTimeline(bici, 3, 0, { from: 1, to: 2 });
    expect(totalSeconds(phases)).toBe(120);
    expect(phases.every((p) => p.series === 1)).toBe(true);
  });

  it("6.3 (C9): el tiempo corrido es un solo trabajo", () => {
    expect(text(buildTimeline([{ cardioDurationMin: 2 }], 1, 0))).toBe("P10 T120");
  });

  it("6.5 (C12): series en 0 cuentan como 1", () => {
    expect(text(buildTimeline([circuit(40, 20)], 0, 60))).toBe("P10 T40");
  });
});

describe("dónde está el reloj", () => {
  const phases = buildTimeline([circuit(40, 20), circuit(40, 20)], 2, 60);

  it.each([
    [0, 0, 10],
    [9_999, 0, 1],
    [10_000, 1, 40],
    [49_001, 1, 1],
    [50_000, 2, 20],
    [130_000, 5, 60],
  ])("5.3 y 5.5: a los %i ms va por la etapa %i y faltan %i s", (ms, index, remaining) => {
    expect(locatePhase(phases, ms)).toEqual({ index, remaining });
  });

  it("5.3: al completar el último trabajo termina", () => {
    expect(locatePhase(phases, 289_999)).toEqual({ index: 8, remaining: 1 });
    expect(locatePhase(phases, 290_000)).toBeNull();
  });

  it("5.14: la serie está hecha al terminar su última pausa, antes del descanso", () => {
    expect(completedSeries(phases, 129_999)).toEqual([]);
    expect(completedSeries(phases, 130_000)).toEqual([0]);
    expect(completedSeries(phases, 290_000)).toEqual([0, 1]);
  });
});
