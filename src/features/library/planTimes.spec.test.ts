import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PlanPDFTemplate from "./components/PlanPDFTemplate";

// Criterio 7.2 de specs/entrenamiento-por-tiempo.
type PdfData = ComponentProps<typeof PlanPDFTemplate>["data"];

describe("tiempos fuera del planificador", () => {
  it("7.2: el PDF muestra los tiempos", () => {
    const exercise = {
      id: "e1", stage_name: "Cardio", exercise_name: "Bici", series: 2, reps: "5' de 20\" x 40\" suave",
      carga: "-", pause: "60", notes: null, display_order: 0,
    };
    const data = {
      title: "Plan", created_at: "2026-01-01", start_date: "2026-01-01", end_date: "2026-02-01", total_weeks: 4,
      days_per_week: 1, studentNames: [],
      days: [{ id: "d1", day_number: 1, day_name: "Día 1", display_order: 0, training_plan_exercises: [exercise] }],
    } as PdfData;
    const html = renderToStaticMarkup(createElement(PlanPDFTemplate, { data }));
    expect(html.replaceAll("&#x27;", "'").replaceAll("&quot;", '"')).toContain("5' de 20\" x 40\" suave");
  });
});
