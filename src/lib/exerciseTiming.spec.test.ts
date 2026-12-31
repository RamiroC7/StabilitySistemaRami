import { describe, expect, it } from "vitest";
import {
  formatSeconds,
  isTimeText,
  parseSeconds,
  parseTiming,
  pauseText,
  repsForSeconds,
  timingSummary,
  type ExerciseTiming,
} from "./exerciseTiming";
import { formatCarga } from "@/features/training/utils/circuitUtils";

// Lo esperado sale de specs/entrenamiento-por-tiempo/requirements.md. El número
// de cada prueba es el criterio de tasks.md.
const timing = (over: Partial<ExerciseTiming> = {}): ExerciseTiming => ({
  v: 1,
  scope: "exercise",
  restKind: "pausa",
  startWith: "work",
  segments: [{ work: 40, rest: 20, reps: 5 }],
  segmentsAre: "tramos",
  ...over,
});

describe("tiempos escritos por el profesor", () => {
  it.each([
    ["40", 40],
    ['40"', 40],
    ["40”", 40],
    ["40''", 40],
    ["40s", 40],
    ["40 seg", 40],
    ["1'", 60],
    ["1 min", 60],
    ["1:30", 90],
    ["1'30\"", 90],
    ["1'30", 90],
    ["0", 0],
  ])("1.5: %s son %i segundos", (text, seconds) => {
    expect(parseSeconds(text)).toBe(seconds);
  });

  it.each(["", "abc", "20m", "1:75", "8-12", "-5", "40 x 20"])("1.5: «%s» no se entiende", (text) => {
    expect(parseSeconds(text)).toBeNull();
  });

  it("1.5: se muestran siempre con el mismo formato", () => {
    expect([40, 60, 90, 0].map(formatSeconds)).toEqual(['40"', "1'", "1'30\"", '0"']);
  });

  it("1.8 y 8.2: un tiempo se distingue de repeticiones y kilos por su unidad", () => {
    expect(['40"', "30s", "1'"].map(isTimeText)).toEqual([true, true, true]);
    expect(["40", "20kg", "8-12", "20m", "-", "", null].map(isTimeText)).toEqual(Array(7).fill(false));
  });

  it("8.2: una carga que es un tiempo se muestra sin kg", () => {
    expect(formatCarga('20"')).toBe('20"');
    expect(formatCarga("20")).toBe("20 kg");
    expect(formatCarga("-")).toBe("—");
  });
});

describe("largo de la serie", () => {
  it("2.2: 5 minutos de 20/40 son 5 repeticiones", () => {
    expect(repsForSeconds({ work: 20, rest: 40, reps: 1 }, 300)).toBe(5);
  });

  it("2.3: si no da exacto usa la cantidad más cercana, con mínimo 1", () => {
    expect(repsForSeconds({ work: 40, rest: 30, reps: 1 }, 300)).toBe(4); // 4,28
    expect(repsForSeconds({ work: 40, rest: 20, reps: 1 }, 160)).toBe(3); // 2,67
    expect(repsForSeconds({ work: 60, rest: 60, reps: 1 }, 10)).toBe(1);
  });
});

describe("texto de respaldo", () => {
  it.each([
    [timing({ scope: "circuit", segments: [{ work: 40, rest: 20, reps: 1 }] }), '40" x 20"'],
    [timing({ scope: "circuit", segments: [{ work: 40, rest: 0, reps: 1 }] }), '40"'],
    [timing({ segments: [{ work: 20, rest: 40, reps: 5 }] }), "5' de 20\" x 40\""],
    [timing({ restKind: "suave", segments: [{ work: 20, rest: 40, reps: 5 }] }), "5' de 20\" x 40\" suave"],
    [
      timing({ restKind: "suave", startWith: "rest", segments: [{ work: 30, rest: 30, reps: 6 }] }),
      "6' de 30\" suave x 30\"",
    ],
    [
      timing({ segments: [{ work: 20, rest: 10, reps: 6 }, { work: 30, rest: 30, reps: 3 }] }),
      "3' de 20\" x 10\" + 3' de 30\" x 30\"",
    ],
    [
      timing({ segmentsAre: "series", segments: [{ work: 10, rest: 20, reps: 12 }, { work: 30, rest: 30, reps: 6 }] }),
      "6' de 10\" x 20\" / 6' de 30\" x 30\"",
    ],
  ])("7.2 y 8.3: resume los tiempos (%#)", (value, text) => {
    expect(timingSummary(value)).toBe(text);
  });

  it("8.3: la pausa guardada la entiende la app sin actualizar", () => {
    // La app lee "10" como 10 minutos: hasta 10 segundos lleva la unidad.
    expect([60, 20, 10, 5, 0].map(pauseText)).toEqual(["60", "20", "10s", "5s", "-"]);
  });
});

describe("datos guardados", () => {
  it("7.1: lo guardado se lee igual", () => {
    expect(parseTiming(JSON.parse(JSON.stringify(timing())))).toEqual(timing());
  });

  it.each([
    null,
    "40/20",
    {},
    { ...timing(), v: 2 },
    { ...timing(), segments: [] },
    { ...timing(), segments: [{ work: null, rest: 20, reps: 1 }] },
    { ...timing(), segments: [{ work: 0, rest: 20, reps: 1 }] },
    { ...timing(), segments: [{ work: 40, rest: -1, reps: 1 }] },
    { ...timing(), segments: [{ work: 40, rest: 20, reps: 0 }] },
  ])("1.7: un dato incompleto o roto no se usa (%#)", (raw) => {
    expect(parseTiming(raw)).toBeNull();
  });
});
