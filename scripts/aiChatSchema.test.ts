import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Criterio 7.3 de specs/entrenamiento-por-tiempo.
describe("asistente", () => {
  it("7.3: sabe leer los tiempos de los ejercicios", () => {
    const prompt = readFileSync("api/ai-chat.js", "utf8");
    const start = prompt.indexOf('"- training_plan_exercises: id');
    const columns = prompt.slice(start, prompt.indexOf('"- training_plan_assignments: id'));
    expect(columns).toMatch(/circuit_group, timing/);
    expect(columns).toMatch(/work.*rest.*reps/s);
  });
});
