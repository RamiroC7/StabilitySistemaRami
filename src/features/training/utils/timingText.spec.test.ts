import { describe, expect, it } from "vitest";
import type { ExerciseTiming } from "@/lib/exerciseTiming";
import { durationText, explainBlock, secondsInWords, timingInWords } from "./timingText";

// Criterios 3.3, 5.1 y 7.2 de specs/entrenamiento-por-tiempo: lo que lee el alumno.
const circuit = (work: number, rest: number, over: Partial<ExerciseTiming> = {}): { timing: ExerciseTiming } => ({
  timing: { v: 1, scope: "circuit", restKind: "pausa", startWith: "work", segmentsAre: "tramos", segments: [{ work, rest, reps: 1 }], ...over },
});
const single = (segments: [number, number, number][], over: Partial<ExerciseTiming> = {}) =>
  circuit(1, 1, { scope: "exercise", segments: segments.map(([work, rest, reps]) => ({ work, rest, reps })), ...over });

describe("textos para el alumno", () => {
  it("5.1: escribe los tiempos en palabras", () => {
    expect([1, 40, 60, 61, 90, 120].map(secondsInWords)).toEqual([
      "1 segundo", "40 segundos", "1 minuto", "1 minuto y 1 segundo", "1 minuto y 30 segundos", "2 minutos",
    ]);
  });

  it("5.1: explica un circuito en pasos", () => {
    expect(explainBlock([circuit(15, 10), circuit(15, 10), circuit(15, 10)], 2, 20)).toEqual([
      "Hacé cada ejercicio durante 15 segundos y descansá 10 segundos antes del siguiente.",
      "Cuando hiciste los 3, completaste una vuelta. Descansá 20 segundos más.",
      "Hacé 2 vueltas en total.",
    ]);
  });

  it("5.1: si un ejercicio dura distinto, manda a mirar cada uno", () => {
    expect(explainBlock([circuit(15, 10), circuit(20, 10)], 1, 20)).toEqual([
      "Hacé los ejercicios en orden. Abajo dice cuánto dura cada uno y cuánto descansás después.",
      "Cuando hiciste los 2, terminaste.",
    ]);
  });

  it("5.1: circuito sin pausas ni descanso, y con ritmo suave", () => {
    expect(explainBlock([circuit(30, 0), circuit(30, 0)], 3, 0)).toEqual([
      "Hacé cada ejercicio durante 30 segundos, uno atrás del otro, sin parar.",
      "Cuando hiciste los 2, completaste una vuelta.",
      "Hacé 3 vueltas en total.",
    ]);
    expect(explainBlock([circuit(30, 15, { restKind: "suave" }), circuit(30, 15, { restKind: "suave" })], 1, 0)[0]).toBe(
      "Hacé cada ejercicio 30 segundos fuerte y 15 segundos suave, y pasá al siguiente.",
    );
  });

  it("5.1: explica un solo ejercicio que alterna", () => {
    expect(explainBlock([single([[20, 40, 5]])], 2, 60)).toEqual([
      "Hacé el ejercicio 20 segundos y descansá 40 segundos. Repetilo 5 veces seguidas.",
      "Eso es una vuelta. Descansá 1 minuto.",
      "Hacé 2 vueltas en total.",
    ]);
  });

  it("3.3: ritmo suave, empezando por cualquiera de las dos partes", () => {
    expect(explainBlock([single([[20, 40, 5]], { restKind: "suave" })], 1, 0)).toEqual([
      "Hacé 20 segundos fuerte y seguí 40 segundos suave, sin parar. Repetilo 5 veces seguidas.",
    ]);
    expect(explainBlock([single([[30, 30, 4]], { restKind: "suave", startWith: "rest" })], 1, 0)).toEqual([
      "Empezá 30 segundos suave y seguí 30 segundos fuerte, sin parar. Repetilo 4 veces seguidas.",
    ]);
  });

  it("5.1: varios tramos, seguidos o uno por vuelta", () => {
    expect(explainBlock([single([[10, 5, 3], [15, 15, 1]])], 1, 0)).toEqual([
      "Hacé el ejercicio 10 segundos y descansá 5 segundos. Repetilo 3 veces seguidas.",
      "Después, hacé el ejercicio 15 segundos y descansá 15 segundos.",
    ]);
    expect(explainBlock([single([[10, 20, 3], [30, 30, 2]], { segmentsAre: "series" })], 2, 60)).toEqual([
      "Vuelta 1: hacé el ejercicio 10 segundos y descansá 20 segundos. Repetilo 3 veces seguidas.",
      "Vuelta 2: hacé el ejercicio 30 segundos y descansá 30 segundos. Repetilo 2 veces seguidas.",
      "Entre una vuelta y otra, descansá 1 minuto.",
    ]);
    // Con más vueltas que tramos, el reloj repite el último.
    expect(explainBlock([single([[10, 20, 1], [30, 30, 1]], { segmentsAre: "series" })], 4, 0)).toEqual([
      "Vuelta 1: hacé el ejercicio 10 segundos y descansá 20 segundos.",
      "Vuelta 2 en adelante: hacé el ejercicio 30 segundos y descansá 30 segundos.",
    ]);
  });

  it("5.1: duración aproximada", () => {
    expect([20, 60, 170, 640].map(durationText)).toEqual(["Dura 1 minuto", "Dura 1 minuto", "Dura unos 3 minutos", "Dura unos 11 minutos"]);
  });

  it("7.2: tiempos de cada ejercicio en la lista", () => {
    expect(timingInWords(circuit(40, 20).timing)).toBe("40 segundos y descansás 20 segundos");
    expect(timingInWords(circuit(40, 0).timing)).toBe("40 segundos");
    expect(timingInWords(single([[20, 40, 5]], { restKind: "suave" }).timing)).toBe("20 segundos fuerte y 40 segundos suave, 5 veces");
    expect(timingInWords(single([[30, 30, 4]], { restKind: "suave", startWith: "rest" }).timing)).toBe("30 segundos suave y 30 segundos fuerte, 4 veces");
    expect(timingInWords(single([[10, 5, 3], [15, 15, 1]]).timing)).toBe(
      "10 segundos y descansás 5 segundos, 3 veces. Después, 15 segundos y descansás 15 segundos",
    );
  });
});
