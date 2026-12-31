import { describe, expect, it } from "vitest";
import { toExerciseRow } from "./planExerciseRow";

const saved = {
  stage_id: null, stage_name: "Cardio", exercise_name: "Bici", video_url: null, series: 2, reps: "5' de 20\" x 40\"",
  carga: "-", pause: "60", notes: null, write_weight: false, cardio_duration_min: null, circuit_group: null,
  timing: { v: 1 as const, scope: "exercise" as const, restKind: "pausa" as const, startWith: "work" as const, segmentsAre: "tramos" as const, segments: [{ work: 20, rest: 40, reps: 5 }] },
};

describe("fila que se guarda", () => {
  // Criterio 7.1 de specs/entrenamiento-por-tiempo.
  it("7.1: duplicar conserva todos los datos, incluidos los tiempos", () => {
    expect(toExerciseRow(saved)).toEqual(saved);
  });

  it("8.1: completa lo vacío y convierte los números, como hasta ahora", () => {
    const row = toExerciseRow({
      stage_id: "", stage_name: "", exercise_name: "Remo", video_url: "", series: "3", reps: "", carga: "", pause: "",
      notes: "", cardio_duration_min: "", circuit_group: "",
    });
    expect(row).toEqual({
      stage_id: null, stage_name: "-", exercise_name: "Remo", video_url: null, series: 3, reps: "-", carga: "-",
      pause: "-", notes: null, write_weight: false, cardio_duration_min: null, circuit_group: null, timing: null,
    });
    expect(toExerciseRow({ ...saved, series: "", cardio_duration_min: "15" })).toMatchObject({ series: 0, cardio_duration_min: 15 });
  });
});
